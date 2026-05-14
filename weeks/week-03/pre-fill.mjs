import OpenAI from 'openai';

const { OPENROUTER_API_KEY } = process.env;
if (!OPENROUTER_API_KEY) {
  console.error('❌ Missing OPENROUTER_API_KEY environment variable');
  process.exit(1);
}

const openai = new OpenAI({
  apiKey: OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

async function performChatCompletion(prefillMessage) {
  const messages = [
    { role: 'system', content: 'You are a Python coding assistant. Output code only.' },
    { role: 'user', content: 'Write a script to scrape a website.' },
  ];
  // If we get a prefill message, add it
  if (prefillMessage) {
    messages.push(prefillMessage);
  }

  const response = await openai.chat.completions.create({
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    messages,
  });

  const text = response.choices[0]?.message?.content;
  return text;
}

async function main() {
  // Make two requests at once, one without prefilling, one with.
  const [noPrefillVersion, prefillVersion] = await Promise.all([
    performChatCompletion(),
    performChatCompletion({
      role: 'assistant',
      content: 'import requests\nfrom bs4 import BeautifulSoup\n\ndef scrape_site(url):',
    }),
  ]);

  console.log('Non-Prefill Version:\n\n', noPrefillVersion);
  console.log('\n\nPrefill Version:\n\n', prefillVersion);
}

main();

/**

Sample output. Notice how the non-prefilled version is returned as Markdown vs. Python code:

$ node --env-file=.env pre-fill.mjs
Non-Prefill Version:

 ```python
import requests
from bs4 import BeautifulSoup

def scrape_website(url):
    # Send a GET request to the website
    response = requests.get(url)

    # Check if the request was successful
    if response.status_code!= 200:
        print("Failed to retrieve the webpage")
        return

    # Parse the HTML content of the webpage
    soup = BeautifulSoup(response.content, 'html.parser')

    # Find all the links on the webpage
    links = soup.find_all('a')

    # Print the URLs of the links
    for link in links:
        print(link.get('href'))

    # Find all the images on the webpage
    images = soup.find_all('img')

    # Print the URLs of the images
    for image in images:
        print(image.get('src'))

    # Find all the paragraphs on the webpage
    paragraphs = soup.find_all('p')

    # Print the text of the paragraphs
    for paragraph in paragraphs:
        print(paragraph.get_text())

# Example usage
scrape_website('https://www.example.com')
```


Prefill Version:

  
    try:
        response = requests.get(url)
        response.raise_for_status() 
        soup = BeautifulSoup(response.text, 'html.parser')
        return soup
    except requests.exceptions.RequestException as e:
        print(f"An error occurred: {e}")
        return None

def main():
    url = "http://example.com"
    soup = scrape_site(url)
    if soup:
        print(soup.prettify())

if __name__ == "__main__":
    main()

*/
