import React, { useState } from 'react';
import { SectionContent, AssignmentSectionKey, sectionTitles } from '../types';
import { generateImage, modifyText } from '../services/geminiService';
import { ChevronDownIcon, LanguagesIcon, LoaderIcon, WandSparklesIcon, ZoomInIcon, ImageIcon } from './icons/Icons';

interface AssignmentSectionProps {
    title: string;
    content: SectionContent;
    mainTopic: string;
}

type LanguageKey = 'english' | 'bengali';

export const AssignmentSection: React.FC<AssignmentSectionProps> = ({ title, content, mainTopic }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [currentContent, setCurrentContent] = useState(content);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeLanguage, setActiveLanguage] = useState<LanguageKey>('english');

    const [image, setImage] = useState<string | null>(null);
    const [showImagePrompt, setShowImagePrompt] = useState(false);
    const [imagePrompt, setImagePrompt] = useState('');
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const [imageError, setImageError] = useState<string | null>(null);

    const displayTitle = sectionTitles[title as AssignmentSectionKey] || { english: title, bengali: '' };

    const handleModify = async (action: 'elaborate' | 'simplify') => {
        setIsLoading(true);
        setError(null);
        try {
            const textToModify = currentContent[activeLanguage];
            const newText = await modifyText(textToModify, action);
            setCurrentContent(prev => ({
                ...prev,
                [activeLanguage]: newText,
            }));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Modification failed.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleImagePrompt = () => {
        const isOpening = !showImagePrompt;
        setShowImagePrompt(isOpening);
        if (isOpening && !imagePrompt) {
            const suggestedPrompt = `A clear, labeled scientific diagram illustrating the concept of "${displayTitle.english}" for the topic "${mainTopic}".`;
            setImagePrompt(suggestedPrompt);
        }
    };

    const handleGenerateImage = async () => {
        if (!imagePrompt.trim()) return;
        setIsGeneratingImage(true);
        setImageError(null);
        setImage(null);
        try {
            const imageData = await generateImage(imagePrompt);
            setImage(imageData);
        } catch (e) {
            setImageError(e instanceof Error ? e.message : 'Failed to generate diagram.');
        } finally {
            setIsGeneratingImage(false);
        }
    };

    const TabButton: React.FC<{ language: LanguageKey; label: string;}> = ({ language, label }) => (
        <button
            onClick={() => setActiveLanguage(language)}
            role="tab"
            aria-selected={activeLanguage === language}
            className={`px-4 py-2 text-sm font-semibold rounded-t-md transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                activeLanguage === language
                ? 'bg-white text-indigo-700 border-slate-200 border-t border-l border-r'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-200'
            }`}
        >
            {label}
        </button>
    );

    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden transition-all duration-300">
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="w-full flex justify-between items-center p-4 bg-slate-50 hover:bg-slate-200 transition-colors"
            >
                <h3 className="text-lg font-bold text-slate-800 text-left">
                    <span className="text-indigo-600">{displayTitle.english}</span> / {displayTitle.bengali}
                </h3>
                <ChevronDownIcon isRotated={isCollapsed} />
            </button>
            {!isCollapsed && (
                <div className="p-4 md:p-6 border-t border-slate-200 relative">
                     {isLoading && (
                        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
                            <LoaderIcon />
                        </div>
                    )}
                    
                    {/* Tabbed Content */}
                    <div>
                        <div className="flex border-b border-slate-200 -mb-px">
                            <TabButton language="english" label="English" />
                            <TabButton language="bengali" label="বাংলা (Bengali)" />
                        </div>
                        <div className="py-4 px-2 border border-slate-200 rounded-b-md border-t-0 bg-white">
                            <div className="prose prose-slate max-w-none whitespace-pre-wrap">
                                {currentContent[activeLanguage]}
                            </div>
                        </div>
                    </div>

                    {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}
                    <div className="mt-6 flex flex-wrap gap-2">
                        <button onClick={() => handleModify('elaborate')} disabled={isLoading} className="flex items-center px-3 py-1.5 text-sm bg-blue-100 text-blue-800 rounded-full hover:bg-blue-200 disabled:opacity-50 transition-colors">
                           <ZoomInIcon /> <span className="ml-1.5">Elaborate</span>
                        </button>
                         <button onClick={() => handleModify('simplify')} disabled={isLoading} className="flex items-center px-3 py-1.5 text-sm bg-purple-100 text-purple-800 rounded-full hover:bg-purple-200 disabled:opacity-50 transition-colors">
                            <WandSparklesIcon /> <span className="ml-1.5">Simplify</span>
                        </button>
                    </div>

                    {/* Image Generation Section */}
                    <div className="mt-6 border-t border-slate-200 pt-6">
                        <button onClick={handleToggleImagePrompt} disabled={!mainTopic.trim()} className="flex items-center px-3 py-1.5 text-sm bg-teal-100 text-teal-800 rounded-full hover:bg-teal-200 disabled:opacity-50 transition-colors">
                            <ImageIcon />
                            <span className="ml-1.5">{showImagePrompt ? 'Cancel Diagram' : 'Generate Diagram'}</span>
                        </button>

                        {showImagePrompt && (
                            <div className="mt-4 space-y-4">
                                <textarea
                                    value={imagePrompt}
                                    onChange={(e) => setImagePrompt(e.target.value)}
                                    placeholder="Describe the diagram you want to generate..."
                                    className="w-full px-3 py-2 text-base border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                                    rows={3}
                                    disabled={isGeneratingImage}
                                />
                                <button onClick={handleGenerateImage} disabled={isGeneratingImage || !imagePrompt.trim()} className="flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-colors">
                                    {isGeneratingImage ? (
                                        <><LoaderIcon className="w-5 h-5 mr-2" /> Generating...</>
                                    ) : (
                                        'Generate'
                                    )}
                                </button>
                            </div>
                        )}

                        {imageError && <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-lg text-sm">{imageError}</div>}
                        
                        <div className="mt-4 flex justify-center items-center bg-slate-50 rounded-lg min-h-[200px] p-4">
                            {isGeneratingImage && <LoaderIcon />}
                            {image && <img src={`data:image/png;base64,${image}`} alt="Generated diagram" className="rounded-lg max-w-full h-auto shadow-sm border border-slate-200" />}
                            {!isGeneratingImage && !image && <p className="text-slate-500 text-sm">Your generated diagram will appear here.</p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};