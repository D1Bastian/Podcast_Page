import { useState } from 'react';

export default function Dashboard() {
  const [podcastTitle, setPodcastTitle] = useState('');
  const [episodes, setEpisodes] = useState<Array<{title: string; audioUrl: string}>>([]);
  const [uploading, setUploading] = useState(false);
  
  const handleCreatePodcast = async () => {
    // In a real app, this would call an API to create a podcast
    alert(`Podcast "${podcastTitle}" created!`);
    setPodcastTitle('');
  };
  
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    try {
      // Get upload URL from backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/upload-url?filename=${encodeURIComponent(file.name)}&contentType=${file.type}`);
      const data = await response.json();
      
      // Upload file directly to R2
      await fetch(data.uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type,
        },
        body: file,
      });
      
      // Add episode to local state (in real app, save to database via backend)
      setEpisodes(prev => [
        ...prev,
        { 
          title: file.name.replace('\\.[^/.]+$', ""), 
          audioUrl: data.audioUrl 
        }
      ]);
      
      alert('Episode uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload episode');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <h1 className="text-2xl font-bold mb-6">Podcast Dashboard</h1>
      
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Create Podcast</h2>
        <div className="flex gap-4">
          <input
            type="text"
            value={podcastTitle}
            onChange={(e) => setPodcastTitle(e.target.value)}
            placeholder="Podcast title"
            className="flex-1 px-4 py-2 border rounded"
          />
          <button
            onClick={handleCreatePodcast}
            className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Create Podcast
          </button>
        </div>
      </div>
      
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Upload Episode</h2>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Select Audio File</label>
          <input
            type="file"
            accept="audio/*"
            onChange={handleUpload}
            disabled={uploading}
            className={`block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100 ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
          {uploading && <p className="mt-2 text-sm text-gray-500">Uploading...</p>}
        </div>
        
        <h3 className="text-lg font-medium mb-3">Episodes</h3>
        {episodes.length === 0 ? (
          <p className="text-gray-500">No episodes uploaded yet</p>
        ) : (
          <ul className="space-y-2">
            {episodes.map((episode, index) => (
              <li key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <div>
                  <p className="font-medium">{episode.title}</p>
                  <p className="text-sm text-gray-500 truncate max-w-xs">{episode.audioUrl}</p>
                </div>
                <audio controls className="mt-2">
                  <source src={episode.audioUrl} type="audio/mpeg" />
                  Your browser does not support the audio element.
                </audio>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}