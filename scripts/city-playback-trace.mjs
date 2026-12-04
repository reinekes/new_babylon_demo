import { open } from 'node:fs/promises';

// Use a dedicated Chrome profile. The raw trace stays local until redacted.
const includedCategories = [
  'blink.user_timing', 'devtools.timeline', 'v8', 'gpu', 'viz', 'cc',
  'disabled-by-default-devtools.timeline', 'disabled-by-default-v8.cpu_profiler'
];

export async function startCityTrace(client) {
  await client.send('Tracing.start', {
    transferMode: 'ReturnAsStream',
    streamFormat: 'json',
    streamCompression: 'gzip',
    traceConfig: {recordMode: 'recordAsMuchAsPossible', includedCategories}
  });
}

export async function stopCityTrace(client, outputPath) {
  const complete = new Promise((resolve) => client.once('Tracing.tracingComplete', resolve));
  await client.send('Tracing.end');
  const {stream, dataLossOccurred} = await complete;
  if (!stream) throw new Error('Chrome did not return a trace stream');
  const file = await open(outputPath, 'w', 0o600);
  try {
    let eof = false;
    while (!eof) {
      const chunk = await client.send('IO.read', {handle: stream, size: 2 ** 20});
      await file.writeFile(Buffer.from(chunk.data, chunk.base64Encoded ? 'base64' : 'utf8'));
      eof = chunk.eof;
    }
  } finally {
    await file.close();
    await client.send('IO.close', {handle: stream});
  }
  if (dataLossOccurred) throw new Error('Chrome reported dropped trace data');
}
