"""Movie API (Week 3) - the Week 2 Express API ported to Python + FastAPI.

Run:  uvicorn main:app --reload
Docs: http://127.0.0.1:8000/docs
"""

from datetime import date
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Response, status
from pydantic import BaseModel, Field, StringConstraints, model_validator

app = FastAPI(
    title="Movie API",
    description="Week 3: my Express Movie API ported to FastAPI",
    version="3.0.0",
)

# Same rule as Week 2: a year between 1888 and the current year + 5
MIN_YEAR = 1888
MAX_YEAR = date.today().year + 5

# Reusable types: a string that is trimmed and must not be empty,
# and an int that must be inside the allowed year range.
NonEmptyStr = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Year = Annotated[int, Field(ge=MIN_YEAR, le=MAX_YEAR)]


# ---------------------------------------------------------------------------
# Pydantic models (replace validateMovie() from Express)
# ---------------------------------------------------------------------------

class MovieCreate(BaseModel):
    """Data the client sends for POST and PUT. All fields are required."""

    title: NonEmptyStr
    year: Year
    genre: NonEmptyStr

    model_config = {
        "json_schema_extra": {
            "examples": [{"title": "Arrival", "year": 2016, "genre": "Sci-Fi"}]
        }
    }


class MovieUpdate(BaseModel):
    """Data the client sends for PATCH. Every field is optional."""

    title: NonEmptyStr | None = None
    year: Year | None = None
    genre: NonEmptyStr | None = None

    # Optional means "may be left out", not "may be null".
    # {"title": null} would otherwise erase the title.
    @model_validator(mode="after")
    def sent_fields_are_not_null(self):
        for field in self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self

    model_config = {"json_schema_extra": {"examples": [{"year": 2011}]}}


class Movie(BaseModel):
    """A movie as the API returns it: the server id plus the client data."""

    id: int
    title: str
    year: int
    genre: str


# ---------------------------------------------------------------------------
# In-memory "database": lives only while the server process runs
# ---------------------------------------------------------------------------

movies: list[dict] = [
    {"id": 1, "title": "Inception", "year": 2010, "genre": "Sci-Fi"},
    {"id": 2, "title": "The Matrix", "year": 1999, "genre": "Sci-Fi"},
    {"id": 3, "title": "Parasite", "year": 2019, "genre": "Thriller"},
    {"id": 4, "title": "The Godfather", "year": 1972, "genre": "Crime"},
    {"id": 5, "title": "Interstellar", "year": 2014, "genre": "Sci-Fi"},
]


def find_movie(movie_id: int) -> dict:
    """Return the movie or stop the request with 404 Not Found."""
    for movie in movies:
        if movie["id"] == movie_id:
            return movie
    raise HTTPException(status_code=404, detail="Movie not found")


def next_id() -> int:
    """Biggest existing id + 1 (safe even after deletes)."""
    return max((movie["id"] for movie in movies), default=0) + 1


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {"message": "Hello from FastAPI"}


# GET /movies?genre=sci-fi&min_year=2000&sort=year
@app.get("/movies", response_model=list[Movie])
def get_movies(
    genre: str | None = None,
    min_year: int | None = None,
    sort: Literal["year", "title"] | None = None,
):
    result = list(movies)  # copy, so the original order never changes

    if genre is not None:
        wanted = genre.strip().lower()
        result = [m for m in result if m["genre"].lower() == wanted]

    if min_year is not None:
        result = [m for m in result if m["year"] >= min_year]

    if sort == "year":
        result.sort(key=lambda m: m["year"])
    elif sort == "title":
        result.sort(key=lambda m: m["title"].lower())

    return result


# GET /movies/{movie_id} -> 200 or 404
@app.get("/movies/{movie_id}", response_model=Movie)
def get_movie(movie_id: int):
    return find_movie(movie_id)


# POST /movies -> 201 or 422
@app.post("/movies", response_model=Movie, status_code=status.HTTP_201_CREATED)
def create_movie(movie: MovieCreate):
    new_movie = {"id": next_id(), **movie.model_dump()}
    movies.append(new_movie)
    return new_movie


# PUT /movies/{movie_id} -> replace the whole movie, keep the id
@app.put("/movies/{movie_id}", response_model=Movie)
def replace_movie(movie_id: int, movie: MovieCreate):
    old = find_movie(movie_id)
    replaced = {"id": old["id"], **movie.model_dump()}
    index = movies.index(old)
    movies[index] = replaced
    return replaced


# PATCH /movies/{movie_id} -> change only the fields the client sent
@app.patch("/movies/{movie_id}", response_model=Movie)
def update_movie(movie_id: int, changes: MovieUpdate):
    movie = find_movie(movie_id)
    movie.update(changes.model_dump(exclude_unset=True))
    return movie


# DELETE /movies/{movie_id} -> 204 (no body) or 404
@app.delete("/movies/{movie_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_movie(movie_id: int):
    movie = find_movie(movie_id)
    movies.remove(movie)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
