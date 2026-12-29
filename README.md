# TimeseriesDocs

[Documentation](https://brendanjohnharris.github.io/TimeseriesDocs.jl/dev/) for TimeseriesTools.jl, TimeseriesMakie.jl, Normalization.jl, and MoreMaps.jl.
The [quick start](https://brendanjohnharris.github.io/TimeseriesDocs.jl/dev/quickstart) covers installation and the power spectrum of a voltage recording.

## Building the documentation locally

Run both commands from the repository root.

```sh
julia --project=docs -e 'using Pkg; Pkg.instantiate()'
julia --project=docs docs/make.jl
```

The first command installs the dependencies in [`docs/Project.toml`](docs/Project.toml).
The package sources point to `main`. If you have a `docs/Manifest.toml`, Julia uses the revisions recorded there.

The second command runs the Documenter examples and builds the site in `docs/build/1/`.
To preview the generated Markdown in `docs/build/.documenter/`, run `npm run docs:dev` from `docs/` after the build.
