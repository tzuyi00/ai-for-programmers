# Week 10 - Multi-Modal LLMs and Advanced I/O

## Topics

1. **Introduction to Multi-Modal LLMs**
   - Multi-modal: models that process and generate text, images, audio, video
   - The unified API pattern: all modalities through the same chat completions endpoint
   - Common multi-modal tasks: visual QA, transcription, image generation, document analysis
   - Model selection: not all models support every modality, comparing quality/cost/speed

2. **Multi-Modal Input Formats**
   - Binary data and JSON: Base64 encoding, MIME types, Data URIs, and URLs
   - Code patterns for encoding and decoding files
   - URLs vs. Base64 encoding: trade-offs and when to use each
   - Supported formats by modality: images, audio, PDFs, video
   - SVG and other text-based image formats LLMs can process or generate directly

3. **Pre-Processing and Token Economics**
   - Preprocessing with local tools vs. sending raw data to a model
   - Image resizing and compression with ImageMagick
   - Audio trimming and format conversion with FFmpeg
   - Using LLMs to write pre-processing commands

4. **Working with Each Modality**
   - Image-to-text: captions, visual QA, OCR+
   - Structured output from visual input: screenshot-to-JSON or diagram-to-code
   - Speech-to-text and text-to-speech
   - Text-to-image generation: prompt engineering differences
   - Prompt and context engineering for multi-modal inputs: domain framing and cross-referencing (Multi-Modal RAG)

5. **Multi-Modal Embeddings**
   - Text-only vs. multi-modal embeddings
   - Embedding images and text into a shared vector space
   - Use case: searching slide decks with text queries

6. **Putting It All Together: A Multi-Modal Support Agent**
   - Combining vision, audio input, context engineering, tool calling, and audio output
   - End-to-end architecture and sequence diagram

## 1. Introduction to Multi-Modal LLMs

Since week 1 of the course, we've been focused on using LLMs with a single **modality**: text. All of the prompts we've sent, and outputs we've generated, have been _text-in_ and _text-out_. This **unimodal** approach is the most popular way of working with LLMs, and was important to master. However, in order to build real-world applications, we often need to go beyond simple text analysis and allow models to "see" an image, "listen" to a piece of audio, or "watch" a video. In addition, users increasingly expect "AI" to be able to **generate** images, audio, and video along with text.

Modern frontier models from Google, Anthropic, OpenAI and other labs are increasingly **multi-modal**. That is, they are trained to process and generate multiple types of data, including text, images, audio, and video. These models are able to map different media types into the the same conceptual space (i.e., via embeddings), and work with any type of data instead of being limited to just text.

## The Unified API Pattern

Historically, working with different media types meant learning completely different APIs and using different AI techniques. You would use one model or endpoint for text generation, another for images, and a third for audio transcription. It was up to the application developer to create a unified experience that tied everything together through these separate APIs.

With multi-modal LLMs, we replace all of this with a single API (e.g., chat completions) that combines multiple media types in a single request/response format. We've already learned how to us it for working with text:

```json
{
  "model": "anthropic/claude-sonnet-4.6",
  "messages": [
    {
      "role": "user",
      "content": "My code has a TypeScript error that I need help with understanding it..."
    }
  ]
}
```

Here we create a prompt using text `content` in a `message`. The model will respond in kind with another `message` that also includes text `content`:

```json
{
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "The error you're seeing means the following..."
      }
    }
  ]
}
```

So far, all of our `message`s have used `content` as a `string.

In order to move to a multi-modal programming style, we have to expand the definition of the `content` we include in `message`s. Instead of passing a single `string` as the message `content`, we will instead pass an **array of content objects**, each specifying its unique `type` as well as the actual data.

For example, to work with text **and** images in the same message, we would pass a `content` array like this:

```json
{
  "model": "anthropic/claude-sonnet-4.6",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "What could I do to improve this UI I'm making?"
        },
        {
          "type": "image_url",
          "image_url": {
            "url": "https://example.com/error-screenshot.png"
          }
        }
      ]
    }
  ]
}
```

This extended `content` structure provides an easy way to mix and match different media types without altering the underlying API. We can use the `content` array to hold not only different media types, but also multiple instances (e.g., two images or 3 separate pieces of text content).

## Common Multi-Modal Tasks

By adding multi-media modalities to chat completions, we are able to program entirely new categories of applications:

- **Visual Question Answering (VQA):** Pass an image and ask questions about its contents (e.g., _"Is there a bird in this picture?"_).
- **Document Analysis:** Send a PDF or a photo of a receipt and ask the model to extract specific fields, summarize the contents, or translate it.
- **Transcription & Speech-to-Text:** Pass an audio file of a meeting and ask the model to generate a transcript and action items.
- **Image Generation:** Pass a text description and ask a model to generate a corresponding image.

## Model Selection: Capabilities, Cost, and Speed

Because multi-modal processing requires different training datasets and massive amounts of compute, **not all models support every modality**. Much as we did when working with structured outputs and tool calling, we will need to carefully consider our application's needs when picking the best model. There are at least three factors to consider:

1. **Capabilities:** A standard text model (e.g., `meta-llama/llama-3.1-8b-instruct`) will return an error if you send it an image. When working with images, you must use a vision-capable model or variant (e.g., `meta-llama/llama-3.2-11b-vision-instruct` or `moonshotai/kimi-k2.5`). Similarly, only specific models support audio or video inputs.
2. **Cost:** Processing pixels and audio waveforms is significantly more expensive than processing text. A single high-resolution image might consume 1,000+ tokens. Even more than we did when working exclusively with text, you need to think carefully about the input and output costs of the model.
3. **Speed:** Multi-modal inputs increase latency and the "Time to First Token" (TTFT). If your application requires "real-time" responses, it will be important to use faster, smaller models (and downscale images).

Models and their capabilities are always changing, and it's important to continually evaluate your options. What was impossible or expensive a few weeks ago may be readily supported today. [OpenRouter makes it easy to search models](https://openrouter.ai/models) with different input and output modalities. For example:

- [Models supporting **text and image** input](https://openrouter.ai/models?fmt=cards&input_modalities=text%2Cimage)
- [Models supporting **text** input and **image** output](https://openrouter.ai/models?fmt=cards&input_modalities=text&output_modalities=image)
- [Models supporting **video and text** input and **text** output](https://openrouter.ai/models?fmt=cards&input_modalities=video%2Ctext&output_modalities=text)

Try searching the [models](https://openrouter.ai/models) list and selecting different **Input Modalities** and **Output Modalities**. Pay attention to the token costs.

## 2. Multi-Modal Input Formats

Including non-textual data means that we have to figure out how to pass binary data and files (e.g., a 5MB photo or a 10MB audio clip) to an LLM. The chat completions API is JSON-based, and JSON is a text-only format. We cannot directly embed raw binary data into a JSON payload. To solve this problem, we'll borrow a number of existing solutions from the early days of the internet.

### Text-Only Formats and Base64

Originally, email was built on [SMTP (Simple Mail Transfer Protocol)](https://en.wikipedia.org/wiki/Simple_Mail_Transfer_Protocol), which was limited to 7-bit ASCII text. You could send messages that included letters and numbers, but if you tried to send a binary file (e.g., a JPEG or a ZIP file), the protocol would corrupt the data, since the binary data requires using code points outside the 7-bit ASCII range.

To solve the email problem, engineers introduced [MIME (Multipurpose Internet Mail Extensions)](https://en.wikipedia.org/wiki/MIME) in the early 1990s. MIME took binary files and encoded them such that they could be represented in standard ASCII text using [Base64 encoding](https://en.wikipedia.org/wiki/Base64).

Here's an example of a 32px PNG image with 16 colours in base64:

```text
iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAEYElEQVR4nLzW+1NUZRgH8F1dDJTLAmFCSyjLtSADRpPAYAwJWShQGLmIMMrVITUQB5NCJFASgbCbcSnD0riYINcFZCKIAlJ0LVS2QSBRIEdwNjZzYPt+/wiPP3xexr293/M+z3OOZK/8dZFI1Kj4GzqqXWG+hwd01TeDN0PTYIHxMqgsqoeVqkEY8uYD2JCTDTttL8IuuxdhWeQ6qCidgNaVbnCJ6Cn/k3Scs8Zy1vkuPH3IB5oYboCaFgd40e0xrIoKhC09u6A26F0oDeffyT581WuOr9qZ7oSHlQVwpCcArq3bJEgCr5JpLEcH7/GXa2Zg1jleZe+5COhn5g7Xy9Khjd5x6PlRNMw0ug8XB+ijRJ5HYMBt2JmxET5o+51Xwug/IRKIHWQJWDoUMXChfAE2mSrgZn/+/oVVrJ9QVS6U2uyDfRuHofZII3QM+g7+mvMO9/sBv65pXQp8LZgJMpdUCJJAHrYeS3h0PHdRIKXFldBt6Uno4L8d1rnI4Bb1Fb7zSyd4XMrK+el9/j35ySiTLf8cpssLobKKFXgrS5gE4g7WzJWhIVgpYgf4+qXCmmHW8r2MlTDgDs/pyW41fM+O/Zlg+DNcuasIuoyNwbLqMmhZx1pyDXyV3/ODTogEkqBZXtnUbZGwNIW7C+xkf3rKlnLXy0yhyjEE3mi7AHWJrKKKr9+G3ebsiUjFVbg/JANmOXMuxb50GjoceCRIAm91GJZmuTGMmngOzuw1gL4JnDlzBz+Gb8wdhG95/AN3ds/CstYb0NnaCnplJ8I/C3iKMZfbYMo8p7LBC+ZCJBBXX+eOfMY463sPaOBdTz2Yb2QPVTZGsNWlHfaM/gtXhG+DuSda+WpCC9xiGwvHzdnbs7uVMFDNTNuVA0IkkNyp98ISkcuq1/7FDlh97Ak8X78Wdu5hf0r75qDJSB5M82DtxwZwsg72x8GqfvZ/fxLvK/NdZ6BBKtUMZwqRQPztpT4sjVYSqGdxDP6m4anUGgbDsZJy7uIwJ0z4MM/g+3pOUGU3Z5dl2mdwjfIyVCg5QTuqG+AZHe8Q14xrBUkQv5wda2VWBVPLuDvFL6yHH/1Y48kWrJN2qyQ45WQJT8qaoLEPnx4sbk0yR4MvNCh/BRbuZ68sxHF2xWfLhEggUZ0/iuXDpGKoXzECC3ScjpKHW6G0i7Pef4KZFiN4B446xf2+HMqduTuJ4Xwvdx2WsQKm7eCJ3t7K73FtTxYigdhpTxYW+Sz74KzpOHTRXYcngh3htbg/4OjqI7B0qoMf+CIHapRT/FQPu33VKb5Tf0MvXDBigocG+fz/Zx8LkkC1g2eweXIN1I3zmkbn8b72jYUJfP4rztrEPDmseIb7HdvXDDfdZG/b27rAoWbOLj0Rp7/cjM+16UXeVN0oRALJoaBFLJem+VRaoy2BxtPcV70Xn5CvKupg6gBzuGv9YIw9r2x3LbNGFXKmmrkzQfGnPKHcZC3T6Acxwf0ZIRL8HwAA//9Y23T2WbvTYAAAAABJRU5ErkJggg==
```

Base64 takes raw binary data and maps it to a **safe alphabet of 64 text characters**: `A-Z, a-z, 0-9, +, /`. You can try encoding and decoding with Base64 [online](https://www.base64encode.org/) or in your terminal:

```sh
# Encode a file and save to a new file
base64 input.txt > encoded.b64

# Decode a file and save to a new file
base64 --decode encoded.b64 > output.txt
```

```powershell
$text = "Hello World"
$bytes = [System.Text.Encoding]::UTF8.GetBytes($text)
[Convert]::ToBase64String($bytes)

$b64 = "SGVsbG8gV29ybGQ="
$bytes = [Convert]::FromBase64String($b64)
[System.Text.Encoding]::UTF8.GetString($bytes)
```

For example, the string `"LLM Programming is fun!"` becomes `"TExNIFByb2dyYW1taW5nIGlzIGZ1biE="` when base64-encoded.

### Text-Only Formats and URLs

Base64 is able to represent any binary data in plain text, but at a cost: **base64 encoding increases file size by about 33%**. Encoding a 10MB audio clip turns it into ~13.3MB of text. In the email world, as attachments became more popular and grew in size, email servers started rejecting massive emails.

Instead of attaching the base64-encoded file directly, a better option was to upload the file separately to a server and send a URL. The recipient's email client could then download the file separately.

Modern LLM APIs use this exact same pattern. Instead of bloating JSON payloads with megabytes of Base64 characters, you can host images, audio, or video on a public server (e.g., an AWS S3 bucket) and pass a URL to the API. The LLM's inference engine will then fetch the file out-of-band and process it with the completion request.

But how does the LLM (or an email client) know what kind of file it is downloading from that URL? This brings us back to MIME. When engineers created MIME, they didn't just invent a way to encode data; they also created **MIME Types** (aka _media types_) to label the data. A MIME type is a standardized two-part identifier, such as `image/jpeg`, `audio/mp3`, or `application/pdf` which indicates the primary (`text` or `image`) and secondary (`html` or `png`) type of data.

When the URL is fetched, the hosting server responds with an HTTP `Content-Type` header containing the resource's MIME type. This tells the LLM exactly how to understand and parse the incoming binary data.

It's also common to combine all of these concepts (URLs, MIME types, and Base64) into a single format called a [Data URI](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data). A data URI is a stand-alone URL that includes both the base64-encoded data as well as the MIME type in one. For example, try opening this URL in your browser: <data:text/html,%3Ch1%3EHello%2C%20World%21%3C%2Fh1%3E>. A `data:` URI can be used anywhere you would normally work with `https://` URLs, and can include any type of data.

Here's a Data URI for the 32px PNG image we looked at above:

```text
data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAEYElEQVR4nLzW+1NUZRgH8F1dDJTLAmFCSyjLtSADRpPAYAwJWShQGLmIMMrVITUQB5NCJFASgbCbcSnD0riYINcFZCKIAlJ0LVS2QSBRIEdwNjZzYPt+/wiPP3xexr293/M+z3OOZK/8dZFI1Kj4GzqqXWG+hwd01TeDN0PTYIHxMqgsqoeVqkEY8uYD2JCTDTttL8IuuxdhWeQ6qCidgNaVbnCJ6Cn/k3Scs8Zy1vkuPH3IB5oYboCaFgd40e0xrIoKhC09u6A26F0oDeffyT581WuOr9qZ7oSHlQVwpCcArq3bJEgCr5JpLEcH7/GXa2Zg1jleZe+5COhn5g7Xy9Khjd5x6PlRNMw0ug8XB+ijRJ5HYMBt2JmxET5o+51Xwug/IRKIHWQJWDoUMXChfAE2mSrgZn/+/oVVrJ9QVS6U2uyDfRuHofZII3QM+g7+mvMO9/sBv65pXQp8LZgJMpdUCJJAHrYeS3h0PHdRIKXFldBt6Uno4L8d1rnI4Bb1Fb7zSyd4XMrK+el9/j35ySiTLf8cpssLobKKFXgrS5gE4g7WzJWhIVgpYgf4+qXCmmHW8r2MlTDgDs/pyW41fM+O/Zlg+DNcuasIuoyNwbLqMmhZx1pyDXyV3/ODTogEkqBZXtnUbZGwNIW7C+xkf3rKlnLXy0yhyjEE3mi7AHWJrKKKr9+G3ebsiUjFVbg/JANmOXMuxb50GjoceCRIAm91GJZmuTGMmngOzuw1gL4JnDlzBz+Gb8wdhG95/AN3ds/CstYb0NnaCnplJ8I/C3iKMZfbYMo8p7LBC+ZCJBBXX+eOfMY463sPaOBdTz2Yb2QPVTZGsNWlHfaM/gtXhG+DuSda+WpCC9xiGwvHzdnbs7uVMFDNTNuVA0IkkNyp98ISkcuq1/7FDlh97Ak8X78Wdu5hf0r75qDJSB5M82DtxwZwsg72x8GqfvZ/fxLvK/NdZ6BBKtUMZwqRQPztpT4sjVYSqGdxDP6m4anUGgbDsZJy7uIwJ0z4MM/g+3pOUGU3Z5dl2mdwjfIyVCg5QTuqG+AZHe8Q14xrBUkQv5wda2VWBVPLuDvFL6yHH/1Y48kWrJN2qyQ45WQJT8qaoLEPnx4sbk0yR4MvNCh/BRbuZ68sxHF2xWfLhEggUZ0/iuXDpGKoXzECC3ScjpKHW6G0i7Pef4KZFiN4B446xf2+HMqduTuJ4Xwvdx2WsQKm7eCJ3t7K73FtTxYigdhpTxYW+Sz74KzpOHTRXYcngh3htbg/4OjqI7B0qoMf+CIHapRT/FQPu33VKb5Tf0MvXDBigocG+fz/Zx8LkkC1g2eweXIN1I3zmkbn8b72jYUJfP4rztrEPDmseIb7HdvXDDfdZG/b27rAoWbOLj0Rp7/cjM+16UXeVN0oRALJoaBFLJem+VRaoy2BxtPcV70Xn5CvKupg6gBzuGv9YIw9r2x3LbNGFXKmmrkzQfGnPKHcZC3T6Acxwf0ZIRL8HwAA//9Y23T2WbvTYAAAAABJRU5ErkJggg==
```

### Working with Base64 and DataURIs in Code

It's simple to convert a binary file to Base64 and/or a Data URI in code:

**TypeScript Example:**

```ts
import fs from 'fs/promises';

async function encodeFileToBase64(filePath: string): Promise<string> {
  // Read the file from disk into a Buffer (raw binary data)
  const fileBuffer: Buffer = await fs.readFile(filePath);

  // Convert the binary Buffer into a Base64 encoded string
  return fileBuffer.toString('base64');
}

async function getBase64DataURI(filePath: string, mimeType: string): Promise<string> {
  // Get the Base64 encoded string
  const base64Data: string = await encodeFileToBase64(filePath);

  // Combine the MIME type and Base64 string into the Data URI format
  return `data:${mimeType};base64,${base64Data}`;
}

// Example usage:
// Returns: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD..."
const imageUri: string = await getBase64DataURI('./screenshot.jpg', 'image/jpeg');
```

**Python Example:**

```python
import base64

def encode_file_to_base64(file_path: str) -> str:
    # Open the file in 'rb' (read binary) mode so we get raw bytes
    with open(file_path, "rb") as file:
        file_data: bytes = file.read()

    # Convert the raw binary data into Base64 encoded bytes
    base64_bytes: bytes = base64.b64encode(file_data)

    # Decode the Base64 bytes into a standard Python string (UTF-8)
    return base64_bytes.decode('utf-8')


def get_base64_data_uri(file_path: str, mime_type: str) -> str:
    # Get the Base64 encoded string
    base64_data: str = encode_file_to_base64(file_path)

    # Combine the MIME type and Base64 string into the Data URI format
    return f"data:{mime_type};base64,{base64_data}"

# Example usage:
# Returns: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD..."
image_uri: str = get_base64_data_uri('./screenshot.jpg', 'image/jpeg')
```

Parsing binary data from a Data URI is done like this:

**TypeScript Example:**

```ts
import fs from 'fs/promises';

export function saveDataUri(dataUri: string, filePath: string): void {
  // Split the Data URI to separate the metadata from the base64 data
  const [header, base64Data] = dataUri.split(',');
  if (!base64Data) {
    throw new Error('Invalid Data URI');
  }

  // Create a binary buffer from the base64 string
  const buffer = Buffer.from(base64Data, 'base64');

  // Write the buffer to the filesystem
  fs.writeFileSync(filePath, buffer);
}

// Example usage:
const uri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...';
saveDataUri(uri, 'output.png');
```

**Python Example:**

```python
import base64

def save_data_uri(data_uri: str, file_path: str) -> None:
    # Split the Data URI at the first comma
    header, encoded_data = data_uri.split(',', 1)

    # Decode the base64 string into raw bytes
    binary_data = base64.b64decode(encoded_data)

    # Write the bytes to a file in binary write mode ('wb')
    with open(file_path, 'wb') as f:
        f.write(binary_data)

# Example usage:
uri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...'
save_data_uri(uri, 'output.png')
```

You can also read the Data URI just like any other URL, and extract the binary data just as you would from a server:

**TypeScript Example:**

```ts
const response = await fetch(dataUri);
const buffer = await response.arrayBuffer();
await fs.writeFile(filePath, buffer);
```

**Python Example:**

```python
from urllib.request import urlopen

with urlopen(data_uri) as response, open(file_path, 'wb') as f:
    f.write(response.read())
```

### Choosing between URLs and Base64 Encoding

We now have two standard ways to represent our binary data in JSON, and we should consider how to choose between them.

**1. Direct URLs**

If your file is already hosted on the public internet, you can generally pass its URL to the model. The API will fetch the file on your behalf before processing the prompt.

- **Pros:** Keeps your request payload small. Faster to send over the network.
- **Cons:** The file must be publicly accessible. It doesn't work for local files on your computer or private files behind authentication.

> [!NOTE]
> To work around the public access requirement, many platforms generate complex, unguessable, and time-limited URLs. Services like Google Photos, AWS S3 (via presigned URLs), and Dropbox allow you to create these temporary sharing links. They act as secure, temporary passes that let the API fetch your file without exposing it permanently to the public internet.

**2. Base64 Encoding (Data URIs)**

If you are working with local files, you must encode the binary file into base64 and potentially a Data URI.

- **Pros:** Works with any local or private file. No hosting required.
- **Cons:** Base64 encoding increases the file size. Sending a large video or high-res image will dramatically increase the size of the JSON request, increasing upload times to the API.

### Supported Formats by Modality

When sending chat completion `messages`, different modalities require you to use different JSON shapes in the `content` objects.

#### Images

Images use the `image_url` type. You can pass either a standard URL or a Base64 Data URI. Supported image formats typically include `image/jpeg`, `image/png`, `image/webp`, and `image/gif`.

```json
content: [
  {
    "type": "image_url",
    "image_url": {
      "url": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
    }
  },
  {
    "type": "image_url",
    "image_url": {
      "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Gfp-wisconsin-madison-the-nature-boardwalk.jpg/2560px-Gfp-wisconsin-madison-the-nature-boardwalk.jpg",
    },
  },
]
```

> [!TIP]
> When sending images and text together, it is generally recommended to put the text prompt first in the array, followed by the images.

#### Audio

Audio inputs use the `input_audio` type. Unlike images, direct audio URLs are often not supported and **audio files must be Base64 encoded**. You must also explicitly specify the `format` along with the base64-encoded `data`. Supported formats typically include: `wav`, `mp3`, `flac`, `ogg`:

```json
{
  "type": "input_audio",
  "input_audio": {
    "data": "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgA...",
    "format": "wav"
  }
}
```

#### Video

Video inputs use the `video_url` type. Videos can be sent via Base64 Data URIs (e.g., `data:video/mp4;base64,...`) or via direct URLs. Supported formats usually include `video/mp4`, `video/mpeg`, `video/mov`, and `video/webm`.

```json
{
  "type": "video_url",
  "video_url": {
    "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  }
}
```

> [!NOTE]
> At the time of writing, working with video and LLMs is still quite new and highly provider-specific. For example, Google's Gemini models natively support YouTube links, allowing you to analyze a video without downloading it first.

#### PDFs

You can work with PDF documents using the `file` type. You must explicitly give the `filename` along with the `file_data`. PDFs can be sent via Base64 Data URIs (e.g., `data:application/pdf;base64,...`) or via direct URLs.

```json
{
  "type": "file",
  "file": {
    "filename": "report.pdf",
    "file_data": "https://example.com/report.pdf"
  }
}
```

> [!NOTE]  
> OpenRouter allows you to send PDFs to **any** model, even models that only support text. If the model doesn't support PDFs natively, OpenRouter will automatically parse the file into text and images before sending it to the model using either native PDF support via the provider or via [Mistral OCR](https://mistral.ai/news/mistral-ocr). Both incur additional cost, currently in the $2 USD per 1,000 page range.

If you need to include the same PDF in a multi-turn conversation, it's important that you don't repeatedly re-parse the PDF on every request. When OpenRouter parses a PDF for you, the API response will include an `annotations` array attached to the assistant's message. This contains the extracted text and images, along with a unique `hash`:

```json
{
  "message": {
    "role": "assistant",
    "content": "The syllabus states that...",
    "annotations": [
      {
        "type": "file",
        "file": {
          "hash": "abc123def456...",
          "name": "syllabus.pdf",
          "content": [ ...parsed text and images... ]
        }
      }
    ]
  }
}
```

To save money and speed up follow-up requests, you can include this `annotations` array in the assistant's message history when you send your next request. OpenRouter will see the `hash`, realize it has already parsed this document, and skip the parsing step.

### SVG: A Special Case

While we usually think of images as grids of pixels (raster graphics like JPEG or PNG), we should also consider [SVG (Scalable Vector Graphics)](https://developer.mozilla.org/en-US/docs/Web/SVG) when working with LLMs. SVG is an XML-based text format that describes shapes, lines, and colours declaratively.

```xml
<svg height="100" width="100" xmlns="http://www.w3.org/2000/svg">
  <circle r="45" cx="50" cy="50" fill="red" />
</svg>
```

Because SVG is just text, you **do not** need to use the `image_url` type or Base64 encode it. Instead, you can simply paste the raw SVG code directly into a standard `text` block in your prompt:

```json
{
  "type": "text",
  "text": "What does this icon represent?\n<svg><circle cx=\"50\" .../></svg>"
}
```

SVG isn't the right format for all situations. For example, you can't represent a photograph with SVG. However, if you're creating diagrams, logos, or other geometric shapes, SVG is worth considering. LLMs are great at understanding and writing SVG, which is just XML, and SVG uses far fewer tokens than passing a high-resolution PNG.

> [!TIP]
> SVG is just one example of a text-based "image" format that works well with LLMs. Many other formats let you describe visual content as plain text, making them naturally compatible with text-based AI models. Some popular options include [Mermaid](https://mermaid.js.org/) (flowcharts and diagrams), [DOT/Graphviz](https://graphviz.org/doc/info/lang.html) (graph descriptions), [PlantUML](https://plantuml.com/) (UML diagrams), [TikZ](https://tikz.dev/) (mathematical and technical figures), and [ASCII art](https://en.wikipedia.org/wiki/ASCII_art) (simple text-based illustrations). If you can describe a visualization as structured text, there's a good chance an LLM can both read and generate it.

## 3. Pre-Processing and Token Economics

When working exclusively with text, we rarely have to worry about the size of our inputs. A paragraph of text might be 50 tokens, costing a fraction of a cent. Even when including large documents, the overall size is typical low. However, when we introduce multi-modal inputs, the costs change dramatically.

Pixels and audio waveforms are dense. A single high-resolution image can consume thousands of tokens. A 10-minute audio clip can easily exceed the context window of smaller models. Because API providers charge based on the number of tokens processed, sending raw, unoptimized media directly to an LLM is a recipe for slow response times and massive API bills.

To build multi-modal applications, we need to think about building a **pre-processing pipeline**. Before sending data to an LLM, we should always ask: _Can I extract or condense what I need using a cheap, local tool first?_

1. **Can a local tool extract/condense the data?**
   - **Yes:** If you only need the text from a digital PDF or the text from a scanned receipt, use a local tool (like [markitdown](https://github.com/microsoft/markitdown) or [Tesseract OCR](https://github.com/tesseract-ocr/tesseract)) to extract it. Then, send only the extracted text to a standard, cheap LLM.
   - **No:** If the task requires actual visual or audio reasoning (e.g., _"describe the emotion in this voice"_ or _"what is wrong with this architectural diagram"_), you must use a multi-modal model. Move to the next step.
2. **Is the file optimized for LLM inference?**
   - **No:** Before sending the file over the network, use CLI tools (like [ImageMagick](https://github.com/ImageMagick/ImageMagick) for images or [FFmpeg](https://github.com/FFmpeg/FFmpeg) for audio/video) to compress, resize, or trim the media.
   - **Yes:** Once the file is as small as possible without losing the necessary detail, send the optimized media to the multi-modal LLM.

For example, vision models cannot process massive images; their neural networks are designed to ingest fixed-size tiles (usually 512px or 1024px square). Any 4K or 8K image you send will be have to be downscaled by the API before it can be used. To save bandwidth and tokens without losing meaningful detail, you should pre-resize your images so the longest edge is between **1024 and 2048 pixels** before sending them.

### Image Resizing

For programmatic image manipulation, [ImageMagick](https://github.com/ImageMagick/ImageMagick) is the industry-standard CLI tool and library. You can use it to shrink, compress, and convert images (among other things). For example, to resize an image so its largest dimension is 1024 pixels, and convert it to a highly compressed JPEG:

```bash
# -resize 1024x1024\>: Shrink to fit within 1024x1024 (don't enlarge small images)
# -quality 80: Set JPEG compression quality to 80%
magick input.png -resize 1024x1024\> -quality 80 optimized.jpg
```

### Audio Trimming and Format Conversion

Audio models typically charge based on the **duration** of the audio file, rather than the file size. However, the file size still matters for network latency and API payload limits.

If you are building an application that records user audio, you should avoid sending raw, uncompressed formats like `.wav` if a compressed format like `.mp3` or `.ogg` is supported. Furthermore, you should trim dead air or silence from the beginning and end of the clip.

The equivalent of ImageMagick for audio and video is [FFmpeg](https://github.com/FFmpeg/FFmpeg). It is a command-line tool that can convert, compress, and trim almost any media format.

For example, to convert a large `.wav` file into a highly compressed, mono-channel `.mp3` optimized for speech recognition, you would use:

```bash
# -i input.wav: The input file
# -ac 1: Downmix to 1 audio channel (mono)
# -ar 16000: Set audio sample rate to 16kHz (standard for speech)
# -b:a 32k: Set audio bitrate to 32 kbps
ffmpeg -i input.wav -ac 1 -ar 16000 -b:a 32k output.mp3
```

### Using LLMs to Write Pre-Processing Commands

If you look at the `magick` and `ffmpeg` commands above, you will notice that their syntax is incredibly dense. Both tools have been in development for decades, resulting in hundreds of obscure flags, filters, and syntax rules.

**Do not try to memorize these commands.**

One of the best meta-skills you can develop as an AI programmer is using LLMs to write your pre-processing pipelines. LLMs have read the entire documentation for `ffmpeg` and `ImageMagick` and are exceptionally good at generating the exact command you need from a natural language prompt.

Instead of spending an hour reading the docs, ask a fast, cheap text model to write it for you:

> _"Write an ffmpeg command to take a 4K .mp4 video, scale it down to 720p, reduce the framerate to 12fps, and extract just the first 30 seconds. Explain what each flag does."_

Which will result in something like this:

````markdown
Here is the exact ffmpeg command you need, optimized for speed and quality:

```bash
ffmpeg -t 30 -i input.mp4 -vf scale=-1:720 -r 12 -c:a copy output.mp4
```

_(Note: Replace `input.mp4` with the name of your 4K video, and `output.mp4` with what you want to name the final file)._

### Explanation of each flag

- **`ffmpeg`**: Starts the FFmpeg program.
- **`-t 30`**: Tells FFmpeg to only process the first **30 seconds** of the video.
  - _Pro-tip:_ Placing this flag _before_ the `-i` flag is highly recommended. It tells FFmpeg to stop reading the input file after 30 seconds, which is significantly faster than reading the whole 4K file and cutting it at the end.
- **`-i input.mp4`**: The **i**nput flag. This specifies the file you want to process.
- **`-vf scale=-1:720`**: Applies a **v**ideo **f**ilter (`-vf`). In this case, the `scale` filter.
  - `720` sets the height of the video to 720 pixels (720p).
  - `-1` tells FFmpeg to automatically calculate the width to maintain the video's original aspect ratio (preventing the video from looking stretched or squished). For a standard 4K video, this will automatically set the width to 1280.
- **`-r 12`**: Sets the output video to a **r**ate of **12** frames per second (fps). FFmpeg will automatically drop frames evenly to get from your original framerate down to 12.
- **`-c:a copy`**: Sets the **c**odec for **a**udio to **copy**. This tells FFmpeg to simply copy the original audio track over to the new file without re-encoding it. This preserves the original audio quality and speeds up the overall process.
- **`output.mp4`**: The name and file format of your final, processed video.
````

You can then take the resulting command and execute it in your application using Node's `child_process.exec()` or Python's `subprocess.run()`.

## 4. Working with Each Modality

Now that we understand how to format, encode, and pre-process our media, let's look at some of the most common programming patterns and use cases for each modality.

### Vision: Image-to-Text and OCR+

The most common use case for vision models is **Visual Question Answering (VQA)**. This involves passing an image and asking the model to describe it, find an object, or answer questions based on the image.

Vision models are also incredibly good at **OCR+** (Optical Character Recognition Plus). Traditional OCR tools (like Tesseract) simply extract raw text from an image, often losing the layout, reading order, and context. A multi-modal LLM doesn't just read the text; it understands the text _and_ visual structure.

If you pass a photo of a complex restaurant receipt to a vision model, it already understands what a receipt is and that the prices on the right correlate to the items on the left, even if the photo is skewed or crumpled.

### Vision: Structured Output from Images

Another powerful multi-modal pattern combines **Vision** with **Structured Outputs** ([Week 5](../week-05/README.md)). By asking a vision model to analyze an image and output the results as a structured JSON object, you can build data-extraction pipelines that bridge the physical and digital worlds.

For example, imagine you are building an app to digitize paper "Lab Equipment Checkout" forms. Students fill these out by hand, which means the text is messy, fields might be crossed out, and the alignment is imperfect. Traditional OCR struggles with this, but a multi-modal LLM handles it easily.

You can pass a scanned photo of the handwritten form and ask the model to extract the details into a prescribed JSON format, following a schema:

```json
{
  "model": "google/gemini-2.5-flash",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Extract the handwritten fields from this equipment checkout form as JSON..."
        },
        {
          "type": "image_url",
          "image_url": { "url": "data:image/jpeg;base64,/9j/4AAQ..." }
        }
      ]
    }
  ],
  "response_format": {
    "type": "json_schema",
    "json_schema": {...}
  }
}
```

The model will read the handwriting, understand the layout of the form, and return a cleanly formatted JSON string that your code can immediately parse and save to a database:

```json
{
  "student_name": "Jane Doe",
  "student_id": "100123456",
  "equipment_requested": ["Raspberry Pi 4", "USB-C Power Supply", "Breadboard"],
  "checkout_date": "2026-02-24",
  "expected_return_date": "2026-02-30",
  "signature_present": true
}
```

This pattern is incredibly versatile. You can use it to digitize handwritten notes, convert photos of receipts into expense reports, or turn a whiteboard architecture diagram into a structured list of cloud components.

### Audio: Speech-to-Text and Text-to-Speech

By adding audio to an application, we can build conversational interfaces and transcription tools.

**Speech-to-Text (Input):**

To transcribe audio, you send an `input_audio` block. Because audio models understand the _tone_ and _inflection_ of the speaker, you can ask for more than just a raw transcript. You can prompt the model to format the output, identify different speakers, or summarize the sentiment:

```json
{
  "type": "text",
  "text": "Transcribe this meeting and extract the 3 main action items."
}
```

**Text-to-Speech (Output):**

Some models can also _generate_ audio responses. In OpenRouter, you [request audio output](https://openrouter.ai/docs/guides/overview/multimodal/audio#audio-output) by modifying the `modalities` array and providing an `audio` configuration object specifying the desired voice and format:

```json
{
  "model": "openai/gpt-4o-audio-preview",
  "modalities": ["text", "audio"],
  "audio": {
    "voice": "alloy",
    "format": "wav"
  },
  "messages": [
    {
      "role": "user",
      "content": "Explain recursion in a friendly, encouraging tone."
    }
  ]
}
```

> [!WARNING]
> Audio output generation often benefits from using **streaming** (`stream: true`). The audio data is delivered incrementally in chunks as Base64 strings, which your application must stitch together and decode into a playable `.wav` or `.mp3` file.

### Text-to-Image Generation

Generating images from text requires a different mental model than standard text generation. While text models thrive on conversational instructions, image generation models respond best to dense, keyword-rich descriptions.

**Prompt Engineering for Images:**

Instead of writing: _"Please draw a picture of a cat sitting on a wall."_

You should write a more specific description, referencing visual cues: _"A fluffy orange tabby cat sitting on a brick wall, golden hour lighting, shallow depth of field, 85mm lens, photorealistic, highly detailed."_

The resulting image(s) will be returned as part of the `response.choices[0].message` within an `images` array:

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "I've generated the image of the cat for you.",
        "images": [
          {
            "type": "image_url",
            "image_url": {
              "url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
            }
          }
        ]
      }
    }
  ]
}
```

![A fluffy orange tabby cat sitting on a brick wall, golden hour lighting, shallow depth of field, 85mm lens, photorealistic, highly detailed.](./generated-image.png)

> [!TIP]
> LLMs are also good at helping you turn your natural language prompt into a better visual reference prompt, since they understand how to describe technical things like lighting, lenses, stylistic patterns, etc. Have a text model rewrite a prompt for an image model!

### Prompt and Context Engineering for Multi-Modal Inputs

When working with text, we use prompt engineering to give the model instructions, persona, constraints, and context engineering to provide the right documents, tool results, and other information necessary to understand our prompts. When we introduce multi-modal inputs, the prompt and context become even more critical because **media is inherently ambiguous**.

A zoomed-in photo of a metal joint could be part of a bridge, a car suspension, or a robotic arm. A short audio clip of someone saying _"Go ahead and kill it"_ could be a gamer talking a robot, someone referring to a paragraph they want removed in a draft, or a sysadmin talking about a frozen server process.

To get reliable results from multi-modal models, you must provide **context** that frames the input media and steers the model toward the correct interpretation. We do this by mixing modalities, combining images or audio with rich text context.

#### Strategy 1: Domain Framing via System Prompts

When passing audio or video, use the system prompt to establish the domain, the speakers, and the expected terminology.

For example, if you are transcribing a highly technical medical meeting, a standard speech-to-text model might misspell complex drug names or acronyms. By providing a "glossary" in the text context, you ground the audio model:

```json
{
  "model": "google/gemini-2.5-flash",
  "messages": [
    {
      "role": "system",
      "content": "You are an expert medical transcriptionist. The attached audio is a post-op summary. Key terms and patient info to watch for: Patient ID 8819, 'Amiodarone', 'Echocardiogram', 'LVEF'..."
    },
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Please transcribe this audio and summarize the next steps."
        },
        {
          "type": "input_audio",
          "input_audio": {
            "data": "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgA...",
            "format": "wav"
          }
        }
      ]
    }
  ]
}
```

You could even extend this setup by providing tools that the model can call when it needs to look something up and validate its understanding.

#### Strategy 2: Cross-Referencing (Multi-Modal RAG)

One of the most powerful ways to use vision models is to provide an image alongside the text documents that explain how to interpret it.

Imagine you are building a coding assistant. A user encounters a strange visual bug in their web application's UI. If you just send the screenshot to the LLM and ask "What's wrong?", the model can only guess. However, if you send the screenshot **and** the source code for that specific UI component, the model can **cross-reference** the visual output with the underlying logic.

````json
{
  "model": "anthropic/claude-sonnet-4.6",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "I have a bug where the 'Submit' button is overlapping the text input on mobile screens. Here is a screenshot of the issue, and the React component code. How do I fix the CSS?"
        },
        {
          "type": "image_url",
          "image_url": {
            "url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
          }
        },
        {
          "type": "text",
          "text": "```tsx\nexport function Form() {\n  return (\n    <div className=\"flex flex-row\">\n      <input type=\"text\" className=\"w-full\" />\n      <button className=\"absolute right-0\">Submit</button>\n    </div>\n  );\n}\n...```"
        }
      ]
    }
  ]
}
````

By grounding the visual evidence in the the source code, the LLM has the right context to provide a better solution. This pattern of combining images with retrieved text context is the foundation of **Multi-Modal RAG**.

## 5. Multi-Modal Embeddings

In [Week 8](../week-08/README.md), we learned how to use **Embeddings** to power semantic search and RAG ([Week 9](../week-09/README.md)) pipelines. We took text documents, passed them through an embedding model, and received a high-dimensional vector representing the _meaning_ of that text. We could then compare the mathematical distance between a user's search query (after embedding) and our document vectors to find the most relevant information.

However, traditional embedding models (like `openai/text-embedding-3-small`) are unimodal, and only understand text. If you have a database of images or collection of audio files, you cannot embed them directly. Historically, developers worked around this by using a vision model to write a text description of the media and then embedding those text descriptions.

Today, we have access to **Multi-Modal Embedding Models**, such as Google's [Gemini Embedding 2](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-embedding-2/) model or NVIDIA's [Llama-Nemotron-Embed-VL-1B-v2](https://build.nvidia.com/nvidia/llama-nemotron-embed-vl-1b-v2/modelcard) model. These models are trained to map _both_ text and images (or other media) into the **same vector space**. Doing so allows you to find the semantic similarity between different media types.

### The Shared Vector Space

In a multi-modal embedding space, the vector for an image of a golden retriever and the vector for the text string `"A fluffy golden retriever"` will be mathematically very close to each other.

This unlocks new capabilities. For example:

1. **Text-to-Image Search:** Search a database of photos using only a text query.
2. **Image-to-Image Search:** Upload a photo to find visually or semantically similar photos.
3. **Image-to-Text Search:** Upload a photo of a landmark to find text articles about that location.

### Use Case: Searching Slide Decks and Rich Documents

Consider the challenge of building a search engine for corporate or academic slide decks. A typical slide contains a mix of bullet points (text) and charts, diagrams, or screenshots (images).

If a user searches for _"architecture diagram of the AWS database"_, a text-only search engine will fail if the slide only contains a picture of the diagram without the exact words "AWS database" written next to it.

With multi-modal embeddings, the pipeline looks like this:

1. **Ingestion:** You parse the PDF slide deck. You extract the text blocks and the images separately.
2. **Embedding:** You pass the text blocks and the images through the multi-modal embedding model, storing all the resulting vectors in your vector database.
3. **Querying:** The user types a text query. You embed that text query using the same multi-modal embedding model.
4. **Retrieval:** You perform a standard similarity search. The database returns the closest vectors, which might be a mix of text paragraphs and actual diagram images that semantically match the query.

Using OpenRouter, generating a multi-modal embedding looks very similar to generating a text embedding, but utilizing the `content` array pattern we learned earlier:

```json
{
  "model": "nvidia/llama-nemotron-embed-vl-1b-v2",
  "input": [
    {
      "content": [
        {
          "type": "image_url",
          "image_url": {
            "url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
          }
        }
      ]
    }
  ]
}
```

The API will return a standard embedding vector array of `2048` floats, which you can then store in a vector database:

```json
{
  "object": "list",
  "data": [
    {
      "object": "embedding",
      "index": 0,
      "embedding": [
        -0.01234,
        0.05678,
        -0.09101,
        ...
      ]
    }
  ]
}
```

By treating images and text (or even audio and video) as interchangeable representations of knowledge, multi-modal embeddings allow us to build search and retrieval systems that understand the world much more like humans do.

## 6. Putting It All Together: A Multi-Modal Support Agent

To truly understand the power of multi-modal LLM programming, let's look at a complete, real-world scenario that combines everything we've learned: images, audio, text, context engineering, and tool calling.

### The Scenario

Imagine you are building a customer support app for a home appliance company. A frustrated user's dishwasher has stopped working. Instead of forcing them to navigate a phone menu or type out a long explanation email, your mobile app allows them to take pictures and talk.

1. The user takes a photo of the dishwasher's control panel, which is flashing an error code.
2. The user holds a button and records a voice memo: _"It stopped in the middle of the cycle, it's making a weird grinding noise, and there's water pooled at the bottom."_
3. The app packages this media, injects the user's account ID and other relevant info from their login session, and sends it to a multi-modal LLM.

The LLM needs to look at the image to identify the appliance and the error code, listen to the audio to understand the symptoms, use tools to check the user's warranty and the appliance manual, and finally, respond with a spoken audio message explaining the solution.

### Architecture

Here is the sequence of events required to orchestrate this interaction:

```mermaid
sequenceDiagram
    actor User
    participant App
    participant LLM as Multi-Modal LLM
    participant DB as Internal Systems

    User->>App: 📷 Photo + 🎤 Voice Memo
    App->>LLM: Send Image + Audio + Tools + Context
    Note over LLM: Analyzes image (sees "E24")<br/>Transcribes audio (hears "grinding")
    LLM->>App: 🛠️ Tool Call: get_warranty(acct_123)
    LLM->>App: 🛠️ Tool Call: search_manual("Dishwasher Model E24")
    App->>DB: Execute queries
    DB-->>App: Return warranty & manual data
    App->>LLM: Send Tool Results + Request Audio Output
    Note over LLM: Synthesizes solution
    LLM-->>App: 🔊 Audio Stream (Base64)
    App->>User: Plays spoken response
```

### 1. Multi-Modal Request

The first LLM request is big. It contains the system prompt (context), the available tools and their definitions, and the user's multi-modal input.

```json
{
  "model": "openai/gpt-4o-audio-preview",
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "get_warranty_status",
        "description": "Look up warranty status using an account ID.",
        "parameters": {
          "type": "object",
          "properties": { "account_id": { "type": "string" } }
        }
      }
    },
    {
      "type": "function",
      "function": {
        "name": "search_appliance_manual",
        "description": "Search the manual for an error code or symptom.",
        "parameters": {
          "type": "object",
          "properties": { "query": { "type": "string" } }
        }
      }
    }
  ],
  "messages": [
    {
      "role": "system",
      "content": "You are a helpful, empathetic appliance support assistant. You will be given an image and voice memo to analyze. NOTE: the user is logged in with account_id: 'acct_88291'. Use your tools to look up their warranty and manual before answering."
    },
    {
      "role": "user",
      "content": [
        {
          "type": "image_url",
          "image_url": {
            "url": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD..."
          }
        },
        {
          "type": "input_audio",
          "input_audio": {
            "data": "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgA...",
            "format": "wav"
          }
        }
      ]
    }
  ]
}
```

### 2. Tool Execution

The LLM processes the request. It uses its vision capabilities to read the "E24" light on the dishwasher display in the photo. It uses its audio capabilities to transcribe the user's voice memo and detect their frustration.

Realizing it needs more information, the LLM pauses its response and asks your application to run the tools:

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": null,
        "tool_calls": [
          {
            "id": "call_abc123",
            "type": "function",
            "function": {
              "name": "get_warranty_status",
              "arguments": "{\"account_id\": \"acct_88291\"}"
            }
          },
          {
            "id": "call_def456",
            "type": "function",
            "function": {
              "name": "search_appliance_manual",
              "arguments": "{\"query\": \"Bosch Dishwasher E24 grinding noise water pooled\"}"
            }
          }
        ]
      }
    }
  ]
}
```

### 3. Generating the Audio Response

Your application executes the database queries and gets the results: the user's warranty expired 2 months ago, and the E24 error combined with a grinding noise indicates a jammed drain pump (usually caused by food debris or broken glass).

You append these tool results to the message history. Because you want the final response to be spoken aloud to the user, you also add the `modalities` and `audio` configuration to this final request:

```json
{
  "model": "openai/gpt-audio",
  "modalities": ["text", "audio"],
  "audio": {
    "voice": "alloy",
    "format": "wav"
  },
  "messages": [
    ... previous messages ...,
    {
      "role": "tool",
      "tool_call_id": "call_abc123",
      "content": "Warranty Status: EXPIRED (Ended Oct 2025)."
    },
    {
      "role": "tool",
      "tool_call_id": "call_def456",
      "content": "Manual Result: Error E24 with grinding noise indicates a jammed drain pump impeller. Fix: Remove filter, scoop out water, remove pump cover, and clear debris."
    }
  ]
}
```

The LLM synthesizes all of this context. It generates a text response, but because we requested audio, it also generates a natural-sounding voice response delivered as a Base64 stream:

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "audio": {
          "id": "audio_789",
          "data": "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgA...",
          "transcript": "I'm so sorry your dishwasher stopped mid-cycle! I see the E24 error on the display. Based on that and the grinding noise you mentioned, it sounds like something is jamming the drain pump. When this happens it's often just a piece of broken glass or a popcorn kernel. Your warranty did expire recently, but this is actually a quick fix you can do yourself. If you'd like, I can send you a short video showing how to remove the filter and clear the pump."
        }
      }
    }
  ]
}
```

The user experience we were able to create using multi-modal chat completions is completely different than a text-only interface. The user didn't have to:

- Find their appliance's serial number.
- Look up what "E24" means.
- Type out a description of a "grinding noise".
- Wait on hold for a human agent.

By combining **Vision** (reading the error code), **Audio Input** (understanding the symptom), **Context Engineering** (injecting the account ID), **Tool Calling** (fetching the manual and warranty), and **Audio Output** (speaking the solution), we built an interface that replaces a lot of complexity and manual work.

A great example of an app like this is [solveto.ca](https://solveto.ca/how-it-works) which lets residents of Toronto use GPS and images from their phone to automatically file incident reports with the city. Multi-modal LLMs are used to analyze the photos and write the report, which is then emailed to the correct city councillor and city of Toronto.

## Conclusion

Multi-modal LLMs represent a fundamental shift in what we can build with AI. This week we're moving from the simple text-in/text-out model we've used since Week 1 to a programming model where images, audio, video, and documents are all first-class inputs and outputs.

However, despite the expanded scope, the underlying API pattern stays the same. The enhanced `content` array in chat completions is a small API change that unlocks a range of new application categories. The hard parts of using this new approach aren't the API calls themselves, but rather the rest of the code that surrounds them:

- **Format and encoding:** Understanding when to use URLs vs. Base64, and how MIME types and Data URIs tie it all together.
- **Pre-processing:** Focusing on media optimization such as resizing images, compressing audio, and extracting text before sending data to a model.
- **Context engineering:** Media is inherently ambiguous. A multi-modal model is only as good as the text context you provide alongside it. Domain framing, glossaries, and cross-referencing source documents with visual evidence are the tools that make multi-modal outputs reliable.
- **Cost and capability awareness:** Not all models support every modality, and multi-modal inputs are significantly more expensive than text. Choosing the right model and optimizing your inputs before sending them is essential.

The final support assistant example we looked at illustrates how these pieces can be combined. Vision, audio input, tool calling, context engineering, and audio output are each individually useful, but together they enable an experience that would have required a team of specialized services and significant integration work just a few years ago.

Understanding how to program with multi-modal LLMs, and how to mix and match media types, enables developers to build all kinds of new "AI-assisted" applications.
