```@meta
CurrentModule = TimeseriesTools
```

# TimeseriesTools.jl

[TimeseriesTools](https://github.com/brendanjohnharris/TimeseriesTools.jl) provides [labeled arrays](base/arrays.md) for time series and spectra.
The labels let you select part of a recording by time, even when the samples are unevenly spaced.

## Installation

Install `TimeseriesTools` in Julia 1.11 or later.

```julia
using Pkg
Pkg.add("TimeseriesTools")
```

## Selecting a time interval

In this series, samples are a quarter of a second apart.
To select the interval from 1 to 2 s, index the time dimension `𝑡` with `1 .. 2`.
Type `\itt` and press Tab to enter `𝑡`.

```@example intro
using TimeseriesTools
x = Timeseries(collect(10:22), 0:0.25:3)
x[𝑡 = 1 .. 2]
```

The result includes both endpoints, giving five values from 14 to 18.
For a [single sample](base/arrays.md#Selection-by-label), use `At` for an exact time or `Near` for the nearest available time.

## Packages

`TimeseriesTools` re-exports [TimeseriesBase](base/timeseries.md), which defines `Timeseries`, and [DimensionalData](https://github.com/rafaqz/DimensionalData.jl), which provides the selectors.
The transformations in [Normalization](../Normalization/index.md) are also available after `using TimeseriesTools`.

Some analyses require an [extension](extensions.md). For example, load `DSP` for the band-pass filter in the [tutorial](tutorial.md).
Install [TimeseriesMakie](../TimeseriesMakie/index.md) separately for plotting.
[Surrogates](analysis/surrogates.md) and [feature extraction](analysis/features.md) also use separate packages.
