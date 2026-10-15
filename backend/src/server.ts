import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';
import xmlbuilder from 'xmlbuilder';

const app = express();
const prisma = new PrismaClient();
app.use(express.json());

// S3/R2 client configuration
const s3Client = new S3Client({
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
  region: 'auto', // R2 uses 'auto' region
});

const BUCKET_NAME = process.env.R2_BUCKET_NAME || '';

// Generate RSS XML for a podcast
async function generateRssFeed(podcastId: string) {
  const podcast = await prisma.podcast.findUnique({
    where: { id: podcastId },
    include: { episodes: true, account: true }
  });
  
  if (!podcast) {
    throw new Error('Podcast not found');
  }
  
  const rss = xmlbuilder.create('rss', { version: '1.0', encoding: 'UTF-8' })
    .att('version', '2.0')
    .att('xmlns:itunes', 'http://www.itunes.com/dtds/podcast-1.0.dtd')
    .att('xmlns:content', 'http://purl.org/rss/1.0/modules/content/')
    .ele('channel')
    .ele('title', podcast.title)
    .ele('description', podcast.description || '')
    .ele('link', `https://example.com/podcast/${podcast.id}`)
    .ele('language', 'en-us')
    .ele('itunes:author', podcast.account?.name || 'Unknown')
    .ele('itunes:summary', podcast.description || '')
    .ele('itunes:owner')
      .ele('itunes:name', podcast.account?.name || 'Unknown')
      .ele('itunes:email', podcast.account?.email || '')
    .up() // itunes:owner
    .ele('itunes:explicit', 'no');
  
  // Add episodes
  for (const episode of podcast.episodes) {
    const item = rss.ele('item');
    item.ele('title', episode.title);
    item.ele('description', episode.description || '');
    item.ele('enclosure', null, { 
      url: episode.audioUrl,
      length: '0', // We don't have file size, but required
      type: 'audio/mpeg'
    });
    item.ele('guid', episode.id);
    item.ele('pubDate', new Date(episode.publishedAt).toUTCString());
    item.ele('itunes:duration', formatDuration(episode.duration || 0));
    item.ele('itunes:explicit', 'no');
    if (episode.description) {
      item.ele('itunes:summary', episode.description);
    }
  }
  
  return rss.end({ pretty: true });
}

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [hrs, mins, secs]
    .map(v => v < 10 ? '0' + v : v)
    .filter((v, i) => i > 0 || v > 0)
    .join(':');
}

// Routes
app.get('/api/podcasts/:podcastId/rss', async (req: Request, res: Response) => {
  try {
    const rssXml = await generateRssFeed(req.params.podcastId);
    res.set('Content-Type', 'application/xml');
    res.send(rssXml);
  } catch (error) {
    console.error('Error generating RSS:', error);
    res.status(500).send({ error: 'Failed to generate RSS feed' });
  }
});

app.get('/api/upload-url', async (req: Request, res: Response) => {
  try {
    const { filename, contentType } = req.query;
    if (!filename || !contentType) {
      return res.status(400).send({ error: 'Filename and contentType required' });
    }
    
    // Generate unique key for R2 storage
    const key = `episodes/${crypto.randomUUID()}-${filename}`;
    
    const putObjectCommand = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: contentType as string,
    });
    
    const signedUrl = await getSignedUrl(s3Client, putObjectCommand, { expiresIn: 3600 });
    
    res.send({ 
      uploadUrl: signedUrl,
      key,
      audioUrl: `https://${BUCKET_NAME}.r2.cloudflarestorage.com/${key}` 
    });
  } catch (error) {
    console.error('Error generating upload URL:', error);
    res.status(500).send({ error: 'Failed to generate upload URL' });
  }
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.send({ status: 'OK' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});