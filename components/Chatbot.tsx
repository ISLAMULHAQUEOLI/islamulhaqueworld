import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { getChatbotResponse } from '../services/geminiService';
import { BotIcon, PaperAirplaneIcon, XIcon, UserIcon, LoaderIcon } from './icons/Icons';

interface ChatbotProps {
    topic: string;
}

const getInitialMessages = (topic: string): ChatMessage[] => {
    const systemInstruction = `You are a helpful and conversational assistant for a student using an assignment writing tool. Your name is 'AssignBot'. The user is currently working on an assignment about: "${topic || 'an unspecified topic'}". Acknowledge this topic in your interactions and offer specific, relevant help. Be friendly and proactive in your assistance.`;
    
    const modelGreeting = topic
        ? `Hello! I'm AssignBot. I see you're working on an assignment about "${topic}". How can I help you with it?`
        : "Hello! I'm AssignBot. How can I help you with your assignment today?";
    
    return [
        { role: 'system', content: systemInstruction },
        { role: 'model', content: modelGreeting }
    ];
};

export const Chatbot: React.FC<ChatbotProps> = ({ topic }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>(() => getInitialMessages(topic));
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen]);
    
    useEffect(() => {
        // Reset the chat with the new topic context if the chatbot is not open
        // or if it's open and the user is not in the middle of a conversation.
        if (!isLoading) {
             setMessages(getInitialMessages(topic));
        }
    }, [topic]);


    const handleSend = async () => {
        if (!input.trim()) return;

        const userMessage: ChatMessage = { role: 'user', content: input };
        const currentMessages = [...messages, userMessage];
        setMessages(currentMessages);
        setInput('');
        setIsLoading(true);

        try {
            // NOTE: getChatbotResponse uses the Gemini API.
            const response = await getChatbotResponse(currentMessages);
            const modelMessage: ChatMessage = { role: 'model', content: response };
            setMessages(prev => [...prev, modelMessage]);
        } catch (error) {
            console.error("Chatbot error:", error);
            const errorMessage: ChatMessage = { role: 'model', content: "Sorry, I'm having trouble connecting right now. Please try again later." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-5 right-5 bg-indigo-600 text-white p-4 rounded-full shadow-lg hover:bg-indigo-700 transition-transform hover:scale-110"
                aria-label="Open chat"
            >
                <BotIcon />
            </button>
        );
    }
    
    return (
        <div className="fixed bottom-5 right-5 w-full max-w-sm h-[70vh] max-h-[600px] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 z-50">
            <header className="flex items-center justify-between p-4 bg-slate-100 border-b border-slate-200 rounded-t-2xl">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                    <BotIcon className="text-indigo-600 mr-2" /> AssignBot
                </h3>
                <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-slate-800">
                    <XIcon />
                </button>
            </header>
            <main className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.filter(m => m.role !== 'system').map((message, index) => (
                    <div key={index} className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}>
                        {message.role === 'model' && <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0"><BotIcon className="text-indigo-600 w-5 h-5"/></div>}
                        <div className={`max-w-[80%] p-3 rounded-2xl ${message.role === 'user' ? 'bg-indigo-500 text-white rounded-br-none' : 'bg-slate-200 text-slate-800 rounded-bl-none'}`}>
                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                         {message.role === 'user' && <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0"><UserIcon className="text-slate-600 w-5 h-5"/></div>}
                    </div>
                ))}
                {isLoading && (
                     <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0"><BotIcon className="text-indigo-600 w-5 h-5"/></div>
                        <div className="max-w-[80%] p-3 rounded-2xl bg-slate-200 text-slate-800 rounded-bl-none">
                            <LoaderIcon className="w-6 h-6" />
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </main>
            <footer className="p-4 border-t border-slate-200">
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleSend()}
                        placeholder="Ask a question..."
                        className="flex-grow w-full px-4 py-2 border border-slate-300 rounded-full focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        disabled={isLoading}
                    />
                    <button
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        className="p-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:bg-indigo-300"
                        aria-label="Send message"
                    >
                        <PaperAirplaneIcon />
                    </button>
                </div>
            </footer>
        </div>
    );
};