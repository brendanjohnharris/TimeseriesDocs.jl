# TimeseriesDocs

This repository contains the [documentation for TimeseriesTools and related Julia packages](https://brendanjohnharris.github.io/TimeseriesDocs.jl/dev/).
For a first example, try the [quick start](https://brendanjohnharris.github.io/TimeseriesDocs.jl/dev/quickstart).

## Building the documentation locally

Run these commands from the root of the repository.

```sh
julia --project=docs -e 'using Pkg; Pkg.instantiate()'
julia --project=docs docs/make.jl
```

The first command installs the dependencies in [docs/Project.toml](docs/Project.toml).
The package sources there point to `main`. If you already have a manifest, Julia uses the revisions it records.

The second command runs the Documenter examples and builds the site in `docs/build/1`.
To preview the site, run `npm run docs:dev` in `docs/` after the build.
