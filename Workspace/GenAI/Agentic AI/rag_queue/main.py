from server import app
import uvicorn
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(dotenv_path=Path(__file__).parent / '../.env')

def main():
   uvicorn.run(app=app, port=8000)

main()