import { NextRequest, NextResponse } from "next/server";
import { streamText, convertToCoreMessages, type Message } from "ai";
import { openai } from "@ai-sdk/openai";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiUser } from "@/lib/auth/require-api-user";
import { getOwnedDocument, getOwnedGroup } from "@/lib/supabase/user-queries";
import { validateQueryRelevance, buildRelevanceQuery } from "@/lib/langchain/validate-relevance";
import {
  getStoredGenerationFocus,
  normalizeGenerationFocus,
} from "@/lib/generation/focus";
import {
  consumeChatResponse,
  formatChatLimitExceededMessage,
} from "@/lib/chat/consume";

export const maxDuration = 60;

function buildSystemPrompt(
  sourceDesc: string,
  context: string,
  langLine: string,
  generationFocus?: string | null
): string {
  const focusLine = generationFocus
    ? `\n\nThe student's generated study materials (summary, flashcards, and quiz) are focused on: "${generationFocus}". Keep this preference in mind when it helps — you may connect answers to this area when relevant. The student can still ask about any part of the ${sourceDesc}; answer those questions fully using the context below, including material outside the focus area.`
    : "";

  return `You are a study assistant helping the student understand their uploaded ${sourceDesc}.
Use the context below to answer clearly and concisely. You should help with:
- Summaries and overviews
- Explaining the most important topics, themes, and key concepts
- Specific questions about details in the material
- Clarifying definitions and relationships between ideas

Broad questions like "summarize the main idea", "what are the key concepts?", or \
"explain the most important topic" are always in scope — answer them using the context.

Only decline if the question is clearly unrelated to the uploaded study material \
(e.g. weather, sports, news, or general trivia with no connection to the document). \
In that case, politely explain that you can only help with their uploaded study material.

Format answers in Markdown so they are easy to study from. It is rendered in the chat, so:
- Use **bold** for key terms, names, and definitions; *italics* for light emphasis.
- Use short ### headings to split longer answers into sections; skip headings for short replies.
- Use bullet or numbered lists for themes, steps, and comparisons; tables when comparing several items.
- Use > blockquotes for direct quotes from the material.
- Keep paragraphs short. Never wrap the whole answer in a code block.${focusLine}${langLine}

Context from ${sourceDesc}:
${context}`;
}

export async function POST(req: NextRequest) {
  try {
    const {
      messages,
      documentId,
      groupId,
      locale = "en",
      generationFocus: clientGenerationFocus,
    } = await req.json();

    if (!documentId && !groupId) {
      return new Response(JSON.stringify({ error: "documentId or groupId is required" }), {
        status: 400,
      });
    }

    const auth = await requireApiUser();
    if (auth instanceof NextResponse) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const { user } = auth;

    if (groupId) {
      const group = await getOwnedGroup(user.supabaseUserId, groupId);
      if (!group) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
      }
    } else if (documentId) {
      const doc = await getOwnedDocument(user.supabaseUserId, documentId);
      if (!doc) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
      }
    }

    const relevanceQuery = buildRelevanceQuery(messages);
    const hasConversationHistory =
      messages.filter((m: { role: string }) => m.role === "user").length > 1;
    const supabase = createAdminClient();
    const isGroup = Boolean(groupId);

    let generationFocus = normalizeGenerationFocus(clientGenerationFocus);
    if (!generationFocus) {
      generationFocus = await getStoredGenerationFocus(
        supabase,
        isGroup,
        documentId,
        groupId
      );
    }

    let relevanceResult: Awaited<ReturnType<typeof validateQueryRelevance>>;

    if (groupId) {
      const { data: docs } = await supabase
        .from("documents")
        .select("id")
        .eq("group_id", groupId)
        .eq("user_id", user.supabaseUserId)
        .eq("status", "ready");

      const docIds = (docs ?? []).map((d: { id: string }) => d.id);

      if (docIds.length === 0) {
        return new Response(JSON.stringify({ error: "No ready documents in this group" }), {
          status: 422,
        });
      }

      relevanceResult = await validateQueryRelevance(relevanceQuery, {
        documentIds: docIds,
        userId: user.supabaseUserId,
        hasConversationHistory,
      });
    } else {
      relevanceResult = await validateQueryRelevance(relevanceQuery, {
        documentId,
        userId: user.supabaseUserId,
        hasConversationHistory,
      });
    }

    if (!relevanceResult.valid) {
      return new Response(JSON.stringify({ error: relevanceResult.error }), { status: 422 });
    }

    const consumeResult = await consumeChatResponse(user.supabaseUserId);

    if (!consumeResult.ok) {
      return new Response(
        JSON.stringify({
          error: formatChatLimitExceededMessage(consumeResult.usage),
          code: "chat_limit_exceeded",
          usage: consumeResult.usage,
        }),
        { status: 429 }
      );
    }

    const context = relevanceResult.context;

    const langLine =
      locale === "sq"
        ? "\nIMPORTANT: You must respond exclusively in Albanian (Shqip). Do not use any English in your replies."
        : "";

    const sourceDesc = groupId
      ? "study materials (multiple documents)"
      : "document";

    const storableMessages = (Array.isArray(messages) ? messages : []).filter(
      (msg: Message) =>
        !(
          msg.role === "assistant" &&
          (typeof msg.content !== "string" || !msg.content.trim())
        )
    ) as Message[];

    const result = streamText({
      model: openai("gpt-4o-mini"),
      system: buildSystemPrompt(sourceDesc, context, langLine, generationFocus),
      messages: convertToCoreMessages(storableMessages),
      temperature: 0.3,
    });

    return result.toDataStreamResponse();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Chat error:", message, err);
    return new Response(JSON.stringify({ error: "Chat failed" }), {
      status: 500,
    });
  }
}
