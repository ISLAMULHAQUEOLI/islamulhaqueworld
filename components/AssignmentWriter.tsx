import React, { useState } from 'react';
import jsPDF from 'jspdf';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { generateAssignment } from '../services/geminiService';
import { AssignmentData, AssignmentSectionKey, sectionTitles, GroundingChunk } from '../types';
import { AssignmentSection } from './AssignmentSection';
import { LoaderIcon, SearchIcon, SparklesIcon, SaveIcon, LoadIcon, CheckIcon, DownloadIcon, DocxIcon, GlobeAltIcon, XIcon } from './icons/Icons';

interface AssignmentWriterProps {
    topic: string;
    setTopic: (topic: string) => void;
}

export const AssignmentWriter: React.FC<AssignmentWriterProps> = ({ topic, setTopic }) => {
    const [assignmentData, setAssignmentData] = useState<AssignmentData | null>(null);
    const [sources, setSources] = useState<GroundingChunk[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'loaded' | 'not_found' | 'error'>('idle');

    const handleGenerate = async () => {
        if (!topic.trim()) {
            setError("Please enter a topic.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setAssignmentData(null);
        setSources([]);
        
        try {
            const { assignmentData: data, sources: fetchedSources } = await generateAssignment(topic);
            setAssignmentData(data);
            setSources(fetchedSources);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleSave = () => {
        if (!assignmentData) return;
        setSaveStatus('saving');
        try {
            localStorage.setItem('assignmentData', JSON.stringify(assignmentData));
            localStorage.setItem('assignmentSources', JSON.stringify(sources));
            localStorage.setItem('assignmentTopic', topic);
            setTimeout(() => setSaveStatus('saved'), 500);
            setTimeout(() => setSaveStatus('idle'), 2500);
        } catch (error) {
            console.error("Failed to save assignment:", error);
            setError("Could not save assignment to local storage.");
            setSaveStatus('idle');
        }
    };

    const handleLoad = () => {
        if (isLoading) return;
        setLoadStatus('loading');
        setError(null);

        try {
            const savedData = localStorage.getItem('assignmentData');
            const savedSources = localStorage.getItem('assignmentSources');
            const savedTopic = localStorage.getItem('assignmentTopic');
            if (savedData && savedTopic) {
                setAssignmentData(JSON.parse(savedData));
                setSources(savedSources ? JSON.parse(savedSources) : []);
                setTopic(savedTopic);
                setLoadStatus('loaded');
                setTimeout(() => setLoadStatus('idle'), 2500);
            } else {
                setLoadStatus('not_found');
                setTimeout(() => setLoadStatus('idle'), 2500);
            }
        } catch (error) {
            console.error("Failed to load assignment:", error);
            setError("Could not load assignment. The saved data might be corrupted.");
            setLoadStatus('error');
            setTimeout(() => setLoadStatus('idle'), 2500);
        }
    };

    const handleDownload = () => {
        if (!assignmentData || !topic) return;

        const doc = new jsPDF();
        const margin = 15;
        let y = margin;
        const pageHeight = doc.internal.pageSize.getHeight();
        const usableWidth = doc.internal.pageSize.getWidth() - margin * 2;

        const addTextWithWrap = (text: string, isTitle: boolean, isSubheading: boolean = false) => {
            const fontSize = isTitle ? 16 : (isSubheading ? 12 : 11);
            const fontStyle = isTitle ? 'bold' : (isSubheading ? 'bold' : 'normal');
            doc.setFontSize(fontSize);
            doc.setFont('helvetica', fontStyle);

            const lines = doc.splitTextToSize(text, usableWidth);
            const textHeight = lines.length * (fontSize / 2.5); // Approximate height

            if (y + textHeight > pageHeight - margin) {
                doc.addPage();
                y = margin;
            }
            
            doc.text(lines, margin, y);
            y += textHeight + (isTitle ? 6 : (isSubheading ? 4 : 2));
        };

        // Main Title
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text(`Assignment Topic: ${topic}`, doc.internal.pageSize.getWidth() / 2, y, { align: 'center' });
        y += 20;

        // Content
        for (const key of Object.keys(assignmentData) as Array<AssignmentSectionKey>) {
            const value = assignmentData[key];
            const titles = sectionTitles[key];

            addTextWithWrap(`${titles.english} / ${titles.bengali}`, true);
            
            addTextWithWrap('English:', false, true);
            addTextWithWrap(value.english, false);
            
            y += 5; // spacing
            
            addTextWithWrap('Bengali (বাংলা):', false, true);
            addTextWithWrap(value.bengali, false);

            y += 10; // Extra space between sections
        }

        // Sources
        if (sources.length > 0) {
            if (y + 20 > pageHeight - margin) {
                doc.addPage();
                y = margin;
            }
            y += 10;
            addTextWithWrap('Sources / References', true);
            sources.forEach((source, index) => {
                if (source.web) {
                    const sourceText = `${index + 1}. ${source.web.title}: ${source.web.uri}`;
                    addTextWithWrap(sourceText, false);
                    y += 2;
                }
            });
        }

        const sanitizedTopic = topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        doc.save(`assignment_${sanitizedTopic}.pdf`);
    };

    const handleDocxDownload = () => {
        if (!assignmentData || !topic) return;

        const children = [
            new Paragraph({
                text: `Assignment Topic: ${topic}`,
                heading: HeadingLevel.TITLE,
                alignment: AlignmentType.CENTER,
                spacing: { after: 400 },
            }),
            ...Object.entries(assignmentData).flatMap(([key, value]) => {
                const titles = sectionTitles[key as AssignmentSectionKey];
                return [
                    new Paragraph({
                        text: `${titles.english} / ${titles.bengali}`,
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 },
                    }),
                    new Paragraph({
                        children: [new TextRun({ text: "English:", bold: true })],
                        spacing: { after: 100 },
                    }),
                    new Paragraph(value.english),
                    new Paragraph({ spacing: { after: 200 } }),
                    new Paragraph({
                        children: [new TextRun({ text: "Bengali (বাংলা):", bold: true })],
                        spacing: { after: 100 },
                    }),
                    new Paragraph(value.bengali),
                ];
            }),
        ];

        if (sources.length > 0) {
            children.push(
                new Paragraph({
                    text: 'Sources / References',
                    heading: HeadingLevel.HEADING_2,
                    spacing: { before: 600, after: 200 },
                })
            );
            sources.forEach((source, index) => {
                if (source.web) {
                    children.push(new Paragraph({
                        text: `${index + 1}. ${source.web.title} - ${source.web.uri}`,
                        bullet: { level: 0 },
                    }));
                }
            });
        }


        const doc = new Document({
            sections: [{ children }],
        });

        const sanitizedTopic = topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        Packer.toBlob(doc).then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `assignment_${sanitizedTopic}.docx`;
            document.body.appendChild(a); // Required for firefox
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        });
    };


    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <header className="text-center mb-8">
                <h1 className="text-4xl font-extrabold text-slate-800">
                    AI-Powered Assignment Writer
                </h1>
                <p className="mt-2 text-lg text-slate-600">
                    Generate bilingual (English & Bengali) academic assignments instantly.
                </p>
            </header>

            <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
                <div className="flex flex-col sm:flex-row gap-4">
                    <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                        placeholder="Enter your assignment topic, e.g., 'Photosynthesis'"
                        className="flex-grow w-full px-4 py-3 text-lg border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                        disabled={isLoading}
                    />
                    <button
                        onClick={handleGenerate}
                        disabled={isLoading || !topic.trim()}
                        className="flex items-center justify-center w-full sm:w-auto px-6 py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-all duration-300"
                    >
                        {isLoading ? (
                           <> <LoaderIcon className="w-6 h-6 mr-2" /> Generating... </>
                        ) : (
                           <> <SearchIcon className="w-6 h-6 mr-2" /> Generate </>
                        )}
                    </button>
                </div>
                 <div className="flex justify-end gap-2 mt-4">
                    <button onClick={handleSave} disabled={!assignmentData || isLoading} className="flex items-center px-3 py-1.5 text-sm bg-gray-100 text-gray-800 rounded-full hover:bg-gray-200 disabled:opacity-50 transition-colors">
                        {saveStatus === 'saved' ? <CheckIcon /> : <SaveIcon />} 
                        <span className="ml-1.5">{saveStatus === 'saved' ? 'Saved!' : 'Save'}</span>
                    </button>
                    <button onClick={handleDownload} disabled={!assignmentData || isLoading} className="flex items-center px-3 py-1.5 text-sm bg-gray-100 text-gray-800 rounded-full hover:bg-gray-200 disabled:opacity-50 transition-colors">
                        <DownloadIcon /> <span className="ml-1.5">Download PDF</span>
                    </button>
                     <button onClick={handleDocxDownload} disabled={!assignmentData || isLoading} className="flex items-center px-3 py-1.5 text-sm bg-gray-100 text-gray-800 rounded-full hover:bg-gray-200 disabled:opacity-50 transition-colors">
                        <DocxIcon /> <span className="ml-1.5">Download DOCX</span>
                    </button>
                    <button onClick={handleLoad} disabled={isLoading || loadStatus !== 'idle'} className="flex items-center px-3 py-1.5 text-sm bg-gray-100 text-gray-800 rounded-full hover:bg-gray-200 disabled:opacity-50 transition-colors w-28 justify-center">
                        {loadStatus === 'idle' && <> <LoadIcon /> <span className="ml-1.5">Load</span> </>}
                        {loadStatus === 'loading' && <> <LoaderIcon className="w-5 h-5 mr-1.5"/> <span>Loading...</span> </>}
                        {loadStatus === 'loaded' && <> <CheckIcon /> <span className="ml-1.5">Loaded!</span> </>}
                        {loadStatus === 'not_found' && <> <XIcon className="w-5 h-5 mr-1.5"/> <span>Not Found</span> </>}
                        {loadStatus === 'error' && <> <XIcon className="w-5 h-5 mr-1.5"/> <span>Failed</span> </>}
                    </button>
                </div>
            </div>

            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-6" role="alert">{error}</div>}

            {isLoading && (
                <div className="text-center py-10">
                    <LoaderIcon className="mx-auto" />
                    <p className="mt-4 text-slate-600 font-semibold">Generating your assignment... Please wait.</p>
                </div>
            )}

            {!isLoading && !assignmentData && (
                <div className="text-center py-20 bg-slate-50 rounded-lg">
                    <SparklesIcon className="mx-auto text-indigo-400" />
                    <h2 className="mt-4 text-2xl font-bold text-slate-700">Ready to Start?</h2>
                    <p className="mt-2 text-slate-500">Enter a topic above to generate your assignment sections.</p>
                </div>
            )}

            {assignmentData && (
                 <div className="space-y-6">
                    {Object.entries(assignmentData).map(([key, value]) => (
                        <AssignmentSection key={key} title={key} content={value} mainTopic={topic} />
                    ))}

                    {sources.length > 0 && (
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
                                <GlobeAltIcon className="mr-2 text-indigo-600" /> Sources & References
                            </h3>
                            <ul className="space-y-3">
                                {sources.map((source, index) => source.web && (
                                    <li key={index} className="text-slate-700 text-sm">
                                        <a href={source.web.uri} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-800 underline transition-colors font-medium break-words">
                                            {source.web.title}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-4 text-xs text-slate-500 italic">
                                These sources were used by the AI to ground the generated information.
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};