import { GoogleGenAI, Type, Content, Modality } from "@google/genai";
import { AssignmentData, ChatMessage, GroundingChunk } from "../types";

// FIX: Initialize GoogleGenAI with apiKey from environment variables, adhering to guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

// FIX: Select an appropriate model for basic text tasks as per guidelines.
const textModel = 'gemini-2.5-flash';
// FIX: Use the high-quality 'imagen-4.0-generate-001' model for image generation.
const imageGenerateModel = 'imagen-4.0-generate-001';


export const generateAssignment = async (topic: string): Promise<{ assignmentData: AssignmentData, sources: GroundingChunk[] }> => {
    // A detailed prompt with custom delimiters for robust parsing without responseSchema.
    const prompt = `Generate a detailed academic assignment on the topic: "${topic}".
Use Google Search to ensure the information is accurate and up-to-date.
Structure the entire output as a single block of text.
For each section, provide content in both English and Bengali.
Use the following markdown headings EXACTLY, and nothing else, to separate sections:

#SECTION:objective:english#
... content ...
#ENDSECTION#

#SECTION:objective:bengali#
... content ...
#ENDSECTION#

#SECTION:principle:english#
... content ...
#ENDSECTION#

#SECTION:principle:bengali#
... content ...
#ENDSECTION#

#SECTION:apparatus:english#
... content ...
#ENDSECTION#

#SECTION:apparatus:bengali#
... content ...
#ENDSECTION#

#SECTION:procedure:english#
... content ...
#ENDSECTION#

#SECTION:procedure:bengali#
... content ...
#ENDSECTION#

#SECTION:precautions:english#
... content ...
#ENDSECTION#

#SECTION:precautions:bengali#
... content ...
#ENDSECTION#

#SECTION:conclusion:english#
... content ...
#ENDSECTION#

#SECTION:conclusion:bengali#
... content ...
#ENDSECTION#
`;

    // FIX: Use ai.models.generateContent and enable search grounding.
    // This requires removing responseSchema and responseMimeType.
    const response = await ai.models.generateContent({
        model: textModel,
        contents: prompt,
        config: {
            tools: [{googleSearch: {}}],
        },
    });

    const text = response.text;
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks.filter(chunk => chunk.web) as GroundingChunk[];

    function parseAssignmentText(text: string): AssignmentData {
        const data: any = {
            objective: {}, principle: {}, apparatus: {}, 
            procedure: {}, precautions: {}, conclusion: {}
        };
        
        const sections: (keyof AssignmentData)[] = ['objective', 'principle', 'apparatus', 'procedure', 'precautions', 'conclusion'];
        const languages: ('english' | 'bengali')[] = ['english', 'bengali'];

        for (const section of sections) {
            for (const lang of languages) {
                const regex = new RegExp(`#SECTION:${section}:${lang}#([\\s\\S]*?)#ENDSECTION#`, 'm');
                const match = text.match(regex);
                if (match && match[1]) {
                    data[section][lang] = match[1].trim();
                } else {
                    data[section][lang] = `Error: Content for section "${section}" (${lang}) could not be generated or parsed.`;
                    console.warn(`Could not parse section: ${section}:${lang}`);
                }
            }
        }
        return data as AssignmentData;
    }

    const assignmentData = parseAssignmentText(text);

    return { assignmentData, sources };
};

export const modifyText = async (text: string, action: 'elaborate' | 'simplify'): Promise<string> => {
    const prompt = `Please ${action} the following text:\n\n"${text}"`;
    // FIX: Use ai.models.generateContent for API calls.
    const response = await ai.models.generateContent({
        model: textModel,
        contents: prompt,
    });
    // FIX: Access the text output correctly from the response object.
    return response.text;
};

// FIX: Refactor to correctly structure chat history for the Gemini API.
export const getChatbotResponse = async (history: ChatMessage[]): Promise<string> => {
    const systemInstruction = history.find(m => m.role === 'system')?.content || 'You are a helpful assistant.';

    // FIX: Convert chat history to the format expected by the Gemini API.
    const contents: Content[] = history
        .filter(m => m.role === 'user' || m.role === 'model')
        .map(m => ({
            role: m.role,
            parts: [{ text: m.content }]
        }));

    // FIX: Use ai.models.generateContent with structured history and system instruction.
    const response = await ai.models.generateContent({
        model: textModel,
        contents: contents,
        config: {
            systemInstruction: systemInstruction,
        }
    });

    // FIX: Access the text output correctly from the response object.
    return response.text;
};

// FIX: Implement image generation using the 'imagen-4.0-generate-001' model via the generateImages method.
export const generateImage = async (prompt: string): Promise<string> => {
    const response = await ai.models.generateImages({
        model: imageGenerateModel,
        prompt: prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/png',
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        return response.generatedImages[0].image.imageBytes;
    }
    
    throw new Error("No image was generated by the model.");
};

// FIX: Implement image editing using the 'gemini-2.5-flash-image' model.
export const editImage = async (base64ImageData: string, mimeType: string, prompt: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: base64ImageData,
                        mimeType: mimeType,
                    },
                },
                {
                    text: prompt,
                },
            ],
        },
        config: {
            // FIX: responseModalities must be an array with a single Modality.IMAGE element.
            responseModalities: [Modality.IMAGE],
        },
    });

    // FIX: Extract the edited image from the response.
    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            return part.inlineData.data;
        }
    }
    
    throw new Error("No edited image was generated by the model.");
};