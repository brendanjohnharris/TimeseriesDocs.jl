```@meta
CurrentModule = TimeseriesTools
```

# [TimeseriesTools.jl](https://www.github.com/brendanjohnharris/TimeseriesTools.jl)

`TimeseriesTools.jl` provides time-series analysis functions for [labeled arrays](base/arrays.md)
built on [DimensionalData.jl](https://github.com/rafaqz/DimensionalData.jl).

## Installation

```julia
using Pkg
Pkg.add("TimeseriesTools")
```

Requires Julia 1.11 or later. The [tutorial](tutorial.md) uses a noisy sinusoid to illustrate
spectral estimation, resampling, and filtering.

## Packages

`TimeseriesTools` re-exports `DimensionalData`, [TimeseriesBase.jl](https://github.com/brendanjohnharris/TimeseriesBase.jl),
and [Normalization.jl](../Normalization/index.md). For example, `using TimeseriesTools` gives you the
selectors `At` and `Near`, the [`Timeseries`](base/timeseries.md) constructor, and `ZScore`.

Load `DSP` for filtering and [other extensions](extensions.md) as needed.
Install [TimeseriesMakie](../TimeseriesMakie/index.md) for plotting,
[TimeseriesToolsSurrogates](analysis/surrogates.md) for surrogates, or one of the
[feature sets](analysis/features.md) for classification.
