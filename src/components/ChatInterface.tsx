"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useChat, type Message } from "ai/react";
import { Send, Loader2, Bot, User, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";
import SelectableContent from "@/components/notes/SelectableContent";
import ChatMarkdown from "@/components/ChatMarkdown";

interface ChatInterfaceProps {
  documentId?: string;
  groupId?: string;
  /** Active generation focus, if the user chose topic-focused materials. */
  generationFocus?: string | null;
  /** Pre-fetched messages from the server — restores the previous conversation. */
  initialMessages?: Message[];
}

interface ChatUsage {
  used: number;
  limit: number | null;
  unlimited: boolean;
  remaining: number | null;
  resetsOn?: string;
}

type ParsedChatError = {
  error?: string;
  code?: string;
};

function getMessageText(msg: Message): string {
  if (typeof msg.content === "string") return msg.content;
  return String(msg.content ?? "");
}

function parseChatApiError(error: Error): ParsedChatError | null {
  const raw = error.message.trim();
  if (!raw) return null;

  try {
    return JSON.parse(raw) as ParsedChatError;
  } catch {
    // useChat sometimes embeds JSON inside a longer message
  }

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]) as ParsedChatError;
    } catch {
      return null;
    }
  }

  return null;
}

function withoutEmptyAssistantMessages(messages: Message[]): Message[] {
  return messages.filter(
    (msg) => !(msg.role === "assistant" && !getMessageText(msg).trim())
  );
}

function withoutFailedAssistantMessages(
  messages: Message[],
  errorText: string
): Message[] {
  return messages.filter(
    (msg) => !(msg.role === "assistant" && getMessageText(msg) === errorText)
  );
}

function toStorableMessages(messages: Message[], errorText: string): Message[] {
  return withoutFailedAssistantMessages(
    withoutEmptyAssistantMessages(messages),
    errorText
  ).map(({ id, role, content }) => ({
    id,
    role,
    content,
  }));
}

export default function ChatInterface({
  documentId,
  groupId,
  generationFocus,
  initialMessages,
}: ChatInterfaceProps) {
  const { t, locale } = useLanguage();
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevLoadingRef = useRef(false);
  const [usage, setUsage] = useState<ChatUsage | null>(null);
  const [limitError, setLimitError] = useState<string | null>(null);

  // Refs so cleanup and event handlers always have fresh values without re-registering effects
  const messagesRef = useRef<Message[]>(initialMessages ?? []);
  const isLoadingRef = useRef(false);
  const prevCountRef = useRef((initialMessages ?? []).length);

  const chatBody = {
    ...(groupId ? { groupId } : { documentId }),
    locale,
    ...(generationFocus ? { generationFocus } : {}),
  };

  const fetchUsage = useCallback(async () => {
    const res = await fetch("/api/chat/usage");
    if (res.ok) {
      setUsage(await res.json());
    }
  }, []);

  useEffect(() => {
    void fetchUsage();
  }, [fetchUsage]);

  const atLimit =
    usage != null && !usage.unlimited && (usage.remaining ?? 0) <= 0;

  const appendAssistantMessage = useCallback(
    (content: string, setMessages: (fn: (prev: Message[]) => Message[]) => void) => {
      setMessages((prev) => [
        ...withoutEmptyAssistantMessages(prev),
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content,
          createdAt: new Date(),
        },
      ]);
    },
    []
  );

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    setMessages,
    reload,
  } = useChat({
    api: "/api/chat",
    body: chatBody,
    initialMessages: initialMessages ?? [],
    onFinish: () => {
      void fetchUsage();
    },
    onError: (error) => {
      const parsed = parseChatApiError(error);

      if (parsed?.code === "chat_limit_exceeded") {
        setLimitError(
          parsed.error ??
            t("chat.limit.reached", {
              used: usage?.used ?? 0,
              limit: usage?.limit ?? 20,
            })
        );
        setMessages((prev) => withoutEmptyAssistantMessages(prev));
        void fetchUsage();
        return;
      }

      if (parsed?.error === "off_topic" || error.message.includes("off_topic")) {
        appendAssistantMessage(t("chat.offTopic"), setMessages);
        return;
      }

      // Leave the user message in place and show the retry banner below it.
      setMessages((prev) => withoutEmptyAssistantMessages(prev));
    },
  });

  const errorText = t("chat.error");
  const visibleMessages = withoutFailedAssistantMessages(
    withoutEmptyAssistantMessages(messages),
    errorText
  );
  const hasUnansweredUser =
    !isLoading &&
    visibleMessages.length > 0 &&
    visibleMessages[visibleMessages.length - 1]?.role === "user";

  // Keep refs in sync
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, hasUnansweredUser]);

  const saveSession = useCallback(
    (msgs: Message[]) => {
      const storable = toStorableMessages(msgs, errorText);
      if (storable.length === 0) return;

      const key = groupId ? { groupId } : { documentId };
      fetch("/api/chat-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...key, messages: storable }),
        keepalive: true,
      }).catch(console.error);
    },
    [documentId, groupId, errorText]
  );

  // Layer 1 — save the user message immediately when sent, before the AI replies.
  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      const lastMsg = messages[messages.length - 1];
      prevCountRef.current = messages.length;
      if (lastMsg?.role === "user") {
        saveSession(messages);
      }
    }
  }, [messages, saveSession]);

  // Layer 2 — save the full exchange once the AI finishes streaming.
  useEffect(() => {
    const justFinished = prevLoadingRef.current && !isLoading;
    prevLoadingRef.current = isLoading;

    if (justFinished && messages.length > 0) {
      saveSession(messages);
      void fetchUsage();
    }
  }, [isLoading, messages, saveSession, fetchUsage]);

  // Layer 3 — save on unmount (full page navigation).
  useEffect(() => {
    return () => {
      let msgs = messagesRef.current;
      if (msgs.length === 0) return;
      if (isLoadingRef.current && msgs[msgs.length - 1]?.role === "assistant") {
        msgs = msgs.slice(0, -1);
      }
      saveSession(msgs);
    };
  // documentId / groupId are stable for the lifetime of this component instance
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading && !atLimit) {
        setLimitError(null);
        handleSubmit(e as unknown as React.FormEvent);
      }
    }
  };

  const suggestions = [
    t("chat.suggestion.1"),
    t("chat.suggestion.2"),
    t("chat.suggestion.3"),
  ];

  return (
    <div className="flex flex-col h-[480px] md:h-[600px]">
      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0 pr-4">
        {visibleMessages.length === 0 && !isLoading ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center space-y-3">
            <div>
              <h3 className="text-heading text-foreground">
                {t("chat.title")}
              </h3>
              <p className="text-sm text-muted-foreground mt-2 max-w-xs leading-relaxed">
                {t("chat.desc")}
              </p>
              {generationFocus && (
                <p className="text-xs text-muted-foreground mt-3 max-w-sm rounded-2xl bg-foreground/[0.04] px-3 py-2">
                  {t("chat.focusNote", { focus: generationFocus })}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={atLimit}
                  onClick={() => {
                    handleInputChange({
                      target: { value: suggestion },
                    } as React.ChangeEvent<HTMLTextAreaElement>);
                  }}
                  className="text-xs font-semibold rounded-full px-3 py-1.5 text-muted-foreground ring-1 ring-foreground/[0.08] hover:text-primary hover:ring-primary/40 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <SelectableContent className="space-y-4 py-4">
            {visibleMessages.map((msg: Message) => {
              const text = getMessageText(msg);
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-3",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[85%] sm:max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-md"
                        : "bg-foreground/[0.05] text-foreground rounded-bl-md"
                    )}
                  >
                    {msg.role === "assistant" ? (
                      <ChatMarkdown content={text} />
                    ) : (
                      <p className="whitespace-pre-wrap">{text}</p>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4 text-secondary-foreground" />
                    </div>
                  )}
                </div>
              );
            })}
            {isLoading && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
                <div className="bg-accent rounded-2xl rounded-bl-sm px-4 py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            {hasUnansweredUser && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-destructive" />
                </div>
                <div className="max-w-[80%] rounded-2xl rounded-bl-sm border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm">
                  <p className="text-foreground">{t("chat.error")}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-2 h-8 gap-1.5 text-xs"
                    disabled={atLimit}
                    onClick={() => {
                      setLimitError(null);
                      void reload();
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t("chat.retry")}
                  </Button>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </SelectableContent>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="pt-4 mt-2">
        {limitError && (
          <p className="mb-2 text-xs text-destructive">{limitError}</p>
        )}
        {atLimit && !limitError && (
          <p className="mb-2 text-xs text-destructive">
            {t("chat.limit.reached", {
              used: usage?.used ?? 0,
              limit: usage?.limit ?? 20,
            })}
          </p>
        )}
        <form
          onSubmit={(e) => {
            if (atLimit) {
              e.preventDefault();
              return;
            }
            setLimitError(null);
            handleSubmit(e);
          }}
          className="flex gap-2 items-end rounded-2xl bg-background/60 p-1.5 ring-1 ring-foreground/[0.08]"
        >
          <Textarea
            value={input}
            onChange={handleInputChange}
            onKeyDown={onKeyDown}
            placeholder={t("chat.placeholder")}
            className="resize-none min-h-[44px] max-h-32 text-sm border-0 bg-transparent shadow-none focus-visible:ring-0"
            rows={1}
            disabled={atLimit}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isLoading || atLimit}
            className="shrink-0"
            aria-label={t("chat.send")}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </form>
        <div className="mt-2 flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{t("chat.hint")}</p>
          {usage && !usage.unlimited && usage.limit != null && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {t("chat.usage.limited", {
                used: usage.used,
                limit: usage.limit,
              })}
              {usage.resetsOn
                ? ` · ${t("chat.usage.resets", { date: usage.resetsOn })}`
                : null}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
