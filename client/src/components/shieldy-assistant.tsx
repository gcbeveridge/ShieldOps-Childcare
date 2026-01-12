import { useState } from "react";
import { MessageCircle, X, Send, AlertTriangle, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const suggestedQuestions = [
  "What are the incident reporting requirements?",
  "How do I handle a medication administration?",
  "What is the parent notification process?",
  "Review my recent policy updates",
];

export function ShieldyAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I'm Shieldy, your compliance assistant. I can help you navigate policies, understand regulations, and follow best practices. How can I assist you today?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "I understand you're asking about \"" + input + "\". This is a placeholder response. In the full implementation, I would provide guidance based on:\n\n1. Your organization's corporate policies\n2. Applicable state regulations\n3. Industry best practices\n\nPlease note: I cannot provide legal or medical advice. For specific legal or medical questions, please consult with appropriate professionals.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    }, 1000);
  };

  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        size="lg"
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50"
        data-testid="button-open-shieldy"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 w-96 shadow-xl z-50 flex flex-col max-h-[600px]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 gap-2 border-b pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
            <Shield className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <CardTitle className="text-base">Shieldy</CardTitle>
            <p className="text-xs text-muted-foreground">Compliance Assistant</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(false)}
          data-testid="button-close-shieldy"
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>

      <div className="bg-amber-50 dark:bg-amber-950/30 px-4 py-2 text-xs flex items-start gap-2 border-b">
        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
        <span className="text-amber-700 dark:text-amber-300">
          Shieldy provides guidance only. Not legal or medical advice. Authority hierarchy: Corporate Policy &gt; State Regulation &gt; Best Practice.
        </span>
      </div>

      <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {messages.length === 1 && (
          <div className="px-4 pb-2">
            <p className="text-xs text-muted-foreground mb-2">Suggested questions:</p>
            <div className="flex flex-wrap gap-1">
              {suggestedQuestions.map((question) => (
                <Badge
                  key={question}
                  variant="secondary"
                  className="cursor-pointer text-xs"
                  onClick={() => handleSuggestedQuestion(question)}
                  data-testid="badge-suggested-question"
                >
                  {question}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="border-t p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Shieldy a question..."
              className="flex-1"
              data-testid="input-shieldy-message"
            />
            <Button type="submit" size="icon" data-testid="button-send-shieldy">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
