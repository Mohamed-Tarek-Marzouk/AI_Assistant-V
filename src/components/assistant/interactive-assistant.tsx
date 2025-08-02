'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, Send, Loader2, User, Sparkles, Mic, MicOff } from 'lucide-react';
import { useLanguage } from '@/contexts/language-context';
import { useUserSettings } from '@/contexts/user-settings-context';
import { useTasks } from '@/contexts/task-context';
import { useNotes } from '@/contexts/notes-context';
import { useToast } from '@/hooks/use-toast';
import {
  interactiveAssistant,
  type AssistantInput,
  type AssistantOutput,
} from '@/ai/flows/interactive-assistant-flow';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { interpolate } from '@/lib/utils';
import type { NewTaskData, NewNoteData } from '@/types';

type Message = {
  role: 'user' | 'model';
  content: string;
};

// Define a type for window to include SpeechRecognition for TypeScript
interface CustomWindow extends Window {
  SpeechRecognition: typeof SpeechRecognition;
  webkitSpeechRecognition: typeof SpeechRecognition;
}
declare const window: CustomWindow;

export function InteractiveAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // New state and refs for voice input
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const { t, locale } = useLanguage();
  const { settings } = useUserSettings();
  const { tasks, addTask, updateTask, deleteTask } = useTasks();
  const { notes, addNote, updateNote, deleteNote } = useNotes();
  const { toast } = useToast();

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      setIsSpeechSupported(true);
      const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognitionAPI();
      
      recognition.continuous = false; // Stop listening once speech ends
      recognition.lang = locale;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.trim();
        setInputValue(transcript);
        setIsListening(false); // Stop listening indicator after result
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        let toastTitle = t('speechRecognitionErrorTitle', "Voice Error");
        let toastDescription;

        if (event.error === 'not-allowed') {
            toastTitle = t('speechRecognitionPermissionDeniedTitle', "Microphone Access Denied");
            toastDescription = t('speechRecognitionPermissionDeniedDesc', "To use voice input, please allow microphone access for this site in your browser's settings.");
        } else {
            toastDescription = t('speechRecognitionErrorDesc', `Sorry, I couldn't understand that. Error: ${event.error}`);
        }

        toast({
            variant: "destructive",
            title: toastTitle,
            description: toastDescription,
        });
        setIsListening(false);
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [locale, t, toast]);

  const handleToggleListening = () => {
    if (!recognitionRef.current) return;
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };


  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim()) return;

    const newMessages: Message[] = [...messages, { role: 'user', content: inputValue }];
    setMessages(newMessages);
    const userQuery = inputValue;
    setInputValue('');
    setIsLoading(true);

    const contextData = {
      tasks: tasks.map(t => ({ id: t.id, title: t.title, priority: t.priority, status: t.status, completed: t.completed, description: t.description })),
      notes: notes.map(n => ({ id: n.id, title: n.title, content: n.content.substring(0, 100) + '...' })),
    };

    const input: AssistantInput = {
      query: userQuery,
      userContext: JSON.stringify(contextData, null, 2),
      history: newMessages.slice(-10),
      language: locale,
    };

    try {
      const result = await interactiveAssistant(input);
      setMessages(prev => [...prev, { role: 'model', content: result.response }]);

      if (result.action) {
        switch (result.action.type) {
          case 'createTask': {
            const taskPayload = result.action.payload;
            await addTask({
              title: taskPayload.title,
              description: taskPayload.description,
              priority: taskPayload.priority || 'Medium',
              status: 'todo',
            });
            toast({
              title: t('assistantTaskCreatedTitle', "Task Created by Assistant"),
              description: interpolate(t('assistantTaskCreatedDesc', `Task "{{title}}" was added.`), { title: taskPayload.title }),
            });
            break;
          }
          case 'updateTask': {
            const { id, data } = result.action.payload;
            await updateTask(id, data);
            toast({ title: t('assistantTaskUpdatedTitle', "Task Updated"), description: t('assistantTaskUpdatedDesc', "The task was updated by the assistant.") });
            break;
          }
          case 'deleteTask': {
            await deleteTask(result.action.payload.id);
            toast({ title: t('assistantTaskDeletedTitle', "Task Deleted"), description: t('assistantTaskDeletedDesc', "The task was deleted by the assistant.") });
            break;
          }
          case 'createNote': {
            await addNote(result.action.payload as NewNoteData);
            toast({ title: t('assistantNoteCreatedTitle', "Note Created"), description: interpolate(t('assistantNoteCreatedDesc', `Note "{{title}}" was created.`), { title: result.action.payload.title }) });
            break;
          }
          case 'updateNote': {
            const { id, data } = result.action.payload;
            await updateNote(id, data);
            toast({ title: t('assistantNoteUpdatedTitle', "Note Updated"), description: t('assistantNoteUpdatedDesc', "The note was updated by the assistant.") });
            break;
          }
          case 'deleteNote': {
            await deleteNote(result.action.payload.id);
            toast({ title: t('assistantNoteDeletedTitle', "Note Deleted"), description: t('assistantNoteDeletedDesc', "The note was deleted by the assistant.") });
            break;
          }
        }
      }

    } catch (error) {
      console.error('Assistant error:', error);
      const errorMessage = t('aiErrorGenericDesc', 'Sorry, I encountered an error. Please try again.');
      setMessages(prev => [...prev, { role: 'model', content: errorMessage }]);
    } finally {
      setIsLoading(false);
    }
  }, [inputValue, messages, tasks, notes, locale, t, addTask, updateTask, deleteTask, addNote, updateNote, deleteNote, toast]);
  
  useEffect(() => {
    if (scrollAreaRef.current) {
        setTimeout(() => {
             if (scrollAreaRef.current) {
                scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
            }
        }, 100);
    }
  }, [messages]);
  
  useEffect(() => {
    if(isOpen && messages.length === 0){
        setMessages([{
            role: 'model',
            content: t('assistantWelcomeMessage', "Hello! I'm Zenith, your personal assistant. How can I help you today? You can ask me about your tasks, goals, or how to use any feature in the app.")
        }])
    }
  }, [isOpen, messages.length, t]);

  if (!settings?.enableInteractiveAssistant) {
    return null;
  }

  return (
    <>
      <Button
        className="fixed bottom-6 end-6 rounded-full h-14 w-14 shadow-lg z-40"
        onClick={() => setIsOpen(true)}
        aria-label={t('openAIAssistant', 'Open AI Assistant')}
      >
        <Bot className="h-7 w-7" />
      </Button>

      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="flex flex-col p-0 w-full sm:max-w-md">
          <SheetHeader className="p-4 border-b">
            <SheetTitle className="flex items-center gap-2 font-headline">
              <Sparkles className="h-5 w-5 text-primary" />
              {t('assistantTitle', 'Zenith Assistant')}
            </SheetTitle>
            <SheetDescription>
              {t('assistantDescription', 'Your smart guide to the app and your data.')}
            </SheetDescription>
          </SheetHeader>
          <ScrollArea className="flex-grow p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    'flex items-start gap-3',
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {message.role === 'model' && (
                    <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                        <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      'max-w-[80%] rounded-lg p-3 text-sm whitespace-pre-wrap',
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    {message.content}
                  </div>
                   {message.role === 'user' && (
                    <Avatar className="h-8 w-8">
                        <AvatarFallback><User className="h-5 w-5"/></AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
               {isLoading && (
                  <div className="flex items-start gap-3 justify-start">
                     <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                        <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                    </Avatar>
                    <div className="bg-muted rounded-lg p-3 flex items-center space-x-2">
                        <Loader2 className="h-4 w-4 animate-spin"/>
                        <span className="text-sm text-muted-foreground">{t('assistantThinking', 'Thinking...')}</span>
                    </div>
                  </div>
               )}
            </div>
          </ScrollArea>
          <SheetFooter className="p-4 border-t bg-background">
            <div className="flex w-full items-center space-x-2">
              <Input
                id="message"
                placeholder={isListening ? t('assistantListeningPlaceholder', 'Listening...') : t('assistantInputPlaceholder', 'Ask me anything...')}
                className="flex-1"
                autoComplete="off"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !isLoading && handleSendMessage()}
                disabled={isLoading}
              />
              {isSpeechSupported && (
                <Button 
                  type="button" 
                  size="icon" 
                  variant={isListening ? "destructive" : "outline"} 
                  onClick={handleToggleListening} 
                  disabled={isLoading} 
                  aria-label={t('toggleVoiceInputAriaLabel', 'Toggle voice input')}
                >
                  {isListening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
                </Button>
              )}
              <Button type="submit" size="icon" onClick={handleSendMessage} disabled={isLoading || !inputValue.trim()}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span className="sr-only">{t('sendMessage', 'Send Message')}</span>
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
