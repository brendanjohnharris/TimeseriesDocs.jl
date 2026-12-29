```@meta
CurrentModule = TimeseriesTools
```

# TimeseriesTools.jl

[TimeseriesTools](https://github.com/brendanjohnharris/TimeseriesTools.jl) lets you work with measurements and their times as a single Julia array.
For example, you can select a second of data by time even if you don't know the sampling rate.

## Installation

Run the following commands in Julia 1.11 or later.

```julia
using Pkg
Pkg.add("TimeseriesTools")
```

## Selecting a time interval

Suppose we have a reading every quarter second. Let's select all the readings from 1 to 2 seconds.

```@example intro
using TimeseriesTools
x = Timeseries(collect(10:22), 0:0.25:3)
x[𝑡 = 1 .. 2]
```

We get five readings because the interval includes both endpoints.
To enter the [time dimension](base/arrays.md#Selection-by-label) `𝑡`, type `\itt` and press Tab.

## Packages

`TimeseriesTools` reexports [TimeseriesBase](base/timeseries.md), [DimensionalData](https://github.com/rafaqz/DimensionalData.jl), and [Normalization](../Normalization/index.md).
You can use the array types, selectors, and normalization functions from these packages as soon as you've loaded `TimeseriesTools`.

Some functions become available when you load another package. For example, the [tutorial](tutorial.md) uses `DSP` to filter a recording and [TimeseriesMakie](../TimeseriesMakie/index.md) to plot it.
See [Extensions](extensions.md) for the packages to load for other analyses.
