
import os
from dotenv import load_dotenv
from openai import OpenAI

# Load environment variables
load_dotenv()

# Create Euri client
client = OpenAI(
    api_key=os.getenv("OPENAI_API_KEY"),
    base_url="https://api.euron.one/api/v1/euri"
)

# Generate a chat response
response = client.chat.completions.create(
    model="euri-auto",
    messages=[
        {
            "role": "system",
            "content": "You are a helpful educational tutor."
        },
        {
            "role": "user",
            "content": "Explain Django models with a simple example."
        }
    ],
    max_tokens=2048
)

# Display the response
print("\nAI Tutor Response:")
print(response.choices[0].message.content.strip())

# Display model and token usage
print("\nModel used:", response.model)

if response.usage:
    print("Total tokens:", response.usage.total_tokens)
   