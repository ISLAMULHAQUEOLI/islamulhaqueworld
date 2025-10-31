import React, { useState } from 'react';
import { AssignmentWriter } from './components/AssignmentWriter';
import { Chatbot } from './components/Chatbot';

function App() {
  const [topic, setTopic] = useState('');

  return (
    <div className="bg-slate-100 min-h-screen font-sans">
      <AssignmentWriter topic={topic} setTopic={setTopic} />
      <Chatbot topic={topic} />
    </div>
  );
}

export default App;