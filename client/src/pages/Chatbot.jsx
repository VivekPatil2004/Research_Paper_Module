import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import * as api from '../api/endpoints';

const Chatbot = () => {
  const [messages, setMessages] = useState([
    { role: 'model', parts: [{ text: "Hello! I'm an AI ornithologist specialized in EMR impact. Ask me about how mobile towers affect birds like House Sparrows!" }] }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    const newMessages = [...messages, { role: 'user', parts: [{ text: userText }] }];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      // Format history for Gemini omitting the very first system-style message if needed, or pass all
      const history = newMessages.slice(0, -1).map(m => ({
          role: m.role,
          parts: m.parts.map(p => ({text: p.text}))
      }));
      
      const res = await api.chatWithGemini(userText, history);
      setMessages([...newMessages, { role: 'model', parts: [{ text: res.data.reply }] }]);
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { role: 'model', parts: [{ text: "Sorry, I am having trouble connecting to my knowledge base right now." }] }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto py-2">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold mb-2">Avian AI Expert</h1>
          <p className="text-muted">Ask questions about magnetoreception, 5G risks, and more.</p>
        </div>
        <div className="flex items-center gap-2 bg-purple-500/20 text-purple-400 px-4 py-2 rounded-full border border-purple-500/30 text-sm font-bold shadow-[0_0_15px_rgba(168,85,247,0.4)]">
          <Sparkles size={16} /> Powered by Gemini AI
        </div>
      </div>

      <div className="flex-1 bg-[#0b141a] rounded-t-2xl border border-gray-800 overflow-hidden flex flex-col relative shadow-2xl">
        {/* WhatsApp-ish Background Image simulation */}
        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6 z-10 relative">
          {messages.map((msg, idx) => {
            const isModel = msg.role === 'model';
            return (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={idx} 
                className={`flex ${isModel ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`flex gap-3 max-w-[80%] ${isModel ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isModel ? 'bg-primary text-gray-900' : 'bg-blue-500 text-white'}`}>
                    {isModel ? <Bot size={18} /> : <User size={18} />}
                  </div>
                  <div className={`p-4 rounded-2xl ${isModel ? 'bg-[#202c33] text-gray-100 rounded-tl-none' : 'bg-[#005c4b] text-white rounded-tr-none'}`}>
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.parts[0].text}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex gap-3 max-w-[80%]">
                <div className="w-8 h-8 rounded-full bg-primary text-gray-900 flex items-center justify-center shrink-0">
                  <Bot size={18} />
                </div>
                <div className="p-4 rounded-2xl bg-[#202c33] text-gray-100 rounded-tl-none flex items-center gap-2">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="bg-[#202c33] p-4 border-t border-gray-800 z-10 w-full relative">
          <form onSubmit={handleSend} className="flex gap-4">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="E.g. Why are sparrows declining near towers?"
              className="flex-1 bg-[#2a3942] text-white px-6 py-4 rounded-full border-none focus:outline-none focus:ring-2 focus:ring-primary placeholder-gray-400 transition-all font-sans"
            />
            <button 
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-primary hover:bg-secondary text-gray-900 w-14 h-14 rounded-full flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(0,255,136,0.2)]"
            >
              <Send size={24} className="ml-1" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
