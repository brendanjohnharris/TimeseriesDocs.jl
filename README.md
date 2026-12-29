# TimeseriesDocs

[Documentation](https://brendanjohnharris.github.io/TimeseriesDocs.jl/dev/) for TimeseriesTools.jl, TimeseriesMakie.jl, Normalization.jl, and MoreMaps.jl.
The [quick start](https://brendanjohnharris.github.io/TimeseriesDocs.jl/dev/quickstart) covers installation and the power spectrum of a voltage recording.

## Building the documentation locally

Use Julia 1.11 or later and run both commands from the repository root.

```sh
julia --project=docs -e 'using Pkg; Pkg.instantiate()'
julia --project=docs docs/make.jl
```

The first command installs the dependencies in [`docs/Project.toml`](docs/Project.toml).
The package sources point to `main`. If you have a `docs/Manifest.toml`, Julia uses the revisions recorded there.

The second command runs the Documenter examples, writes the Markdown to `docs/build/.documenter/`, and builds the site in `docs/build/1/`.

To preview the built site with Node.js and npm, run `npm run docs:preview` from `docs/` and open the address it prints.
