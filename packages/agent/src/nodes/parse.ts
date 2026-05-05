import fs from 'fs';
import type { InvoiceState } from '../lib/state';
import LlamaCloud from '@llamaindex/llama-cloud';

if (!process.env.LLAMA_CLOUD_API_KEY) {
  throw new Error('LLAMA_CLOUD_API_KEY is not set');
}

export async function parseNode(state: InvoiceState): Promise<Partial<InvoiceState>> {
  console.log('--- PARSING PDF ---');
  const client = new LlamaCloud({ apiKey: process.env.LLAMA_CLOUD_API_KEY });

  const file = await client.files.create({
    file: fs.createReadStream(state.filePath),
    purpose: 'parse',
  });

  const result = await client.parsing.parse({
    file_id: file.id,
    tier: 'agentic',
    version: 'latest',
    expand: ['markdown'],
  });

  const pages = result.markdown?.pages ?? [];

  if (!pages.length) {
    console.log('❌ PDF is empty or is a scanned image without text.');
    throw new Error('NOT_AN_INVOICE');
  }

  // Filter to successfully parsed pages (MarkdownResultPage has a 'markdown' field)
  const rawText = pages
    .filter((page): page is LlamaCloud.Parsing.ParsingGetResponse.Markdown.MarkdownResultPage =>
      'markdown' in page,
    )
    .map((page) => page.markdown)
    .join('\n\n');

  if (!rawText.trim()) {
    console.log('❌ All pages failed to parse.');
    throw new Error('NOT_AN_INVOICE');
  }

  console.log(`✅ Extracted ${rawText.length} characters from ${pages.length} pages.`);

  return {
    rawText,
    status: 'PARSING',
  };
}
