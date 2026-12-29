# TimeseriesDocs

[Documentation](https://brendanjohnharris.github.io/TimeseriesDocs.jl/dev/) for TimeseriesTools.jl,
TimeseriesMakie.jl, Normalization.jl, and MoreMaps.jl.

## Building the documentation locally

[`docs/Project.toml`](docs/Project.toml) specifies the `main` branches used for the examples.
Run both commands from the repository root.

```sh
julia --project=docs -e 'using Pkg; Pkg.instantiate()'
julia --project=docs docs/make.jl
```

The build writes the site to `docs/build/1/`. To preview it, run `npm run docs:dev` from `docs/`.
