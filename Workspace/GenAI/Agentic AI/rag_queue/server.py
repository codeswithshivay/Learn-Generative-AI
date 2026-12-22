# Imports
from fastapi import FastAPI

# Application
app = FastAPI()

# Route
@app.get("/")
def root():
   return {"message": "FastAPI server is running"}