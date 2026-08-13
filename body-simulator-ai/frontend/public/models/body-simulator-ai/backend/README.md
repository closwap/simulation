# Backend — Body Simulator AI

FastAPI. Three responsibilities and nothing else:

1. turn one sentence into one structured action (`app/services/`),
2. clamp that action to published limits (`app/simulation/validation.py`),
3. optionally project the resulting curve (`app/simulation/engine.py`).

    pip install -r requirements.txt
    cp .env.example .env
    uvicorn app.main:app --reload

Interactive docs on <http://localhost:8000/docs>.

## Adding an LLM provider

Write a class in `app/services/llm.py` that implements `interpret()`, then add
one line to `build_provider()`. Nothing else in the codebase knows which model
is running.
