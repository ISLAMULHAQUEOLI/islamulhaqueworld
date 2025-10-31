import React, { useState, useCallback } from 'react';
import { generateImage, editImage } from '../services/geminiService';
import { fileToBase64 } from '../utils/fileUtils';
import { LoaderIcon, UploadIcon, WandSparklesIcon } from './icons/Icons';

type Tab = 'generate' | 'edit';

export const ImageStudio: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('generate');
    
    // State for Image Generation
    const [generatePrompt, setGeneratePrompt] = useState('');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generateError, setGenerateError] = useState<string | null>(null);

    // State for Image Editing
    const [editPrompt, setEditPrompt] = useState('');
    const [sourceImage, setSourceImage] = useState<{ data: string; mimeType: string; url: string } | null>(null);
    const [editedImage, setEditedImage] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editError, setEditError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleGenerate = async () => {
        if (!generatePrompt.trim()) return;
        setIsGenerating(true);
        setGenerateError(null);
        setGeneratedImage(null);
        try {
            const imageData = await generateImage(generatePrompt);
            setGeneratedImage(imageData);
        } catch (e) {
            setGenerateError(e instanceof Error ? e.message : 'An unknown error occurred during image generation.');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleEdit = async () => {
        if (!editPrompt.trim() || !sourceImage) return;
        setIsEditing(true);
        setEditError(null);
        setEditedImage(null);
        try {
            const imageData = await editImage(sourceImage.data, sourceImage.mimeType, editPrompt);
            setEditedImage(imageData);
        } catch (e) {
            setEditError(e instanceof Error ? e.message : 'An unknown error occurred during image editing.');
        } finally {
            setIsEditing(false);
        }
    };

    const handleFileChange = async (file: File | null) => {
        if (file && file.type.startsWith('image/')) {
            try {
                setEditError(null);
                setEditedImage(null);
                const base64Data = await fileToBase64(file);
                setSourceImage({
                    data: base64Data,
                    mimeType: file.type,
                    url: URL.createObjectURL(file)
                });
            } catch (error) {
                setEditError("Failed to read the image file.");
            }
        } else {
            setEditError("Please select a valid image file.");
        }
    };

    const handleDragEvents = (e: React.DragEvent<HTMLLabelElement>, isEntering: boolean) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(isEntering);
    };

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        handleDragEvents(e, false);
        const file = e.dataTransfer.files?.[0];
        handleFileChange(file || null);
    };

    const TabButton: React.FC<{ tab: Tab; label: string }> = ({ tab, label }) => (
        <button
            onClick={() => setActiveTab(tab)}
            role="tab"
            aria-selected={activeTab === tab}
            className={`px-4 py-2 text-lg font-semibold rounded-t-lg transition-colors ${
                activeTab === tab 
                ? 'bg-white border-b-0 border-slate-200 border-l border-r border-t text-indigo-600' 
                : 'bg-slate-50 hover:bg-slate-200 text-slate-600'
            }`}
        >
            {label}
        </button>
    );

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <header className="text-center mb-8">
                <h2 className="text-3xl font-extrabold text-slate-800">Image Studio</h2>
                <p className="mt-2 text-lg text-slate-600">
                    Create new images or edit existing ones with AI.
                </p>
            </header>

            <div className="flex border-b border-slate-200">
                <TabButton tab="generate" label="Generate Image" />
                <TabButton tab="edit" label="Edit Image" />
            </div>

            <div className="bg-white p-6 rounded-b-xl rounded-tr-xl shadow-lg">
                {activeTab === 'generate' && (
                    <div role="tabpanel" className="space-y-4">
                        <p className="text-slate-600">Describe the image you want to create.</p>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <input
                                type="text"
                                value={generatePrompt}
                                onChange={(e) => setGeneratePrompt(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                                placeholder="e.g., A futuristic city skyline at sunset"
                                className="flex-grow w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                                disabled={isGenerating}
                            />
                            <button onClick={handleGenerate} disabled={isGenerating || !generatePrompt.trim()} className="flex items-center justify-center w-full sm:w-auto px-6 py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-all duration-300">
                                {isGenerating ? <><LoaderIcon className="w-6 h-6 mr-2" /> Generating...</> : 'Generate'}
                            </button>
                        </div>
                        {generateError && <div className="text-red-600 bg-red-100 p-3 rounded-lg">{generateError}</div>}
                        <div className="mt-4 flex justify-center items-center bg-slate-100 rounded-lg min-h-[300px]">
                            {isGenerating && <LoaderIcon />}
                            {generatedImage && <img src={`data:image/png;base64,${generatedImage}`} alt="Generated image" className="rounded-lg max-w-full h-auto shadow-md" />}
                            {!isGenerating && !generatedImage && <p className="text-slate-500">Your generated image will appear here.</p>}
                        </div>
                    </div>
                )}
                
                {activeTab === 'edit' && (
                    <div role="tabpanel" className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h3 className="font-semibold text-slate-700 mb-2">1. Upload your image</h3>
                                {!sourceImage ? (
                                    <label
                                        onDragEnter={(e) => handleDragEvents(e, true)}
                                        onDragLeave={(e) => handleDragEvents(e, false)}
                                        onDragOver={(e) => e.preventDefault()}
                                        onDrop={handleDrop}
                                        className={`flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                                    >
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                            <UploadIcon className="text-slate-400 mb-3" />
                                            <p className="mb-2 text-sm text-slate-500"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                                            <p className="text-xs text-slate-500">PNG, JPG, WEBP, etc.</p>
                                        </div>
                                        <input id="dropzone-file" type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e.target.files?.[0] || null)} />
                                    </label>
                                ) : (
                                    <div className="relative">
                                        <img src={sourceImage.url} alt="Source for editing" className="rounded-lg max-w-full h-auto shadow-md" />
                                        <button onClick={() => setSourceImage(null)} className="absolute top-2 right-2 bg-black bg-opacity-50 text-white rounded-full p-1 hover:bg-opacity-75">&times;</button>
                                    </div>
                                )}
                            </div>
                             <div>
                                <h3 className="font-semibold text-slate-700 mb-2">2. Describe your edit</h3>
                                <div className="flex flex-col gap-4">
                                     <textarea
                                        value={editPrompt}
                                        onChange={(e) => setEditPrompt(e.target.value)}
                                        placeholder="e.g., Add a retro filter"
                                        className="w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition h-24"
                                        disabled={isEditing || !sourceImage}
                                    />
                                    <button onClick={handleEdit} disabled={isEditing || !editPrompt.trim() || !sourceImage} className="flex items-center justify-center w-full px-6 py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-all duration-300">
                                        {isEditing ? <><LoaderIcon className="w-6 h-6 mr-2" /> Applying...</> : <><WandSparklesIcon className="w-5 h-5 mr-2" /> Apply Edit</>}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {editError && <div className="text-red-600 bg-red-100 p-3 rounded-lg">{editError}</div>}
                        
                        <div className="mt-4 flex justify-center items-center bg-slate-100 rounded-lg min-h-[300px]">
                            {isEditing && <LoaderIcon />}
                            {editedImage && <img src={`data:image/png;base64,${editedImage}`} alt="Edited image" className="rounded-lg max-w-full h-auto shadow-md" />}
                            {!isEditing && !editedImage && <p className="text-slate-500">Your edited image will appear here.</p>}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};