```@meta
CurrentModule = TimeseriesMakie
```

# [TimeseriesMakie](https://www.github.com/brendanjohnharris/TimeseriesMakie.jl)

`TimeseriesMakie` adds plotting recipes for time series, spectra, and spike trains to
[Makie.jl](https://github.com/MakieOrg/Makie.jl).

## Installation

On Julia 1.11 or later, install `TimeseriesMakie` with a Makie backend (`CairoMakie`, `GLMakie`,
or `WGLMakie`).

```julia
using Pkg
Pkg.add(["TimeseriesMakie", "CairoMakie"])
using TimeseriesMakie, CairoMakie
```

For labeled arrays and spectra, also install and load [`TimeseriesTools`](../TimeseriesTools/index.md).

## Recipes

| Input | Recipe | Plot |
|:---|:---|:---|
| Two or three coordinates | [`trajectory`](recipes.md#Trajectory) | Path colored by step length, sample index, or a vector of values |
| Three coordinates | [`shadows`](recipes.md#Shadows) | Projections onto the axis panes |
| Two or three coordinates | [`trail`](recipes.md#Trail) | Path that fades toward the first point |
| Two coordinates | [`kinetic`](recipes.md#Kinetic) | Line that narrows at tight turns and near other parts of the curve |
| Matrix | [`traces`](recipes.md#Traces) | One line per column, optionally stacked |
| Spike times by neuron | [`spikeraster`](recipes.md#Spike-raster) | One marker per spike, one row per neuron |
| Pooled spike times | [`psth`](recipes.md#PSTH) | Peri-stimulus time histogram |
| Spike counts or rates by neuron and time | [`ratemap`](recipes.md#Rate-map) | Heatmap of firing rates |
| Spectrum | [`plotspectrum`](recipes.md#Spectrum) | Power against frequency on logarithmic axes |
| Spectrum | [`spectrumplot`](recipes.md#Spectrum) | Power against frequency on custom axes |

See the [reference](reference.md) for the attributes of each recipe.

## Plotting time series

With `TimeseriesTools` loaded, `plot(x)` reads the coordinates from the dimensions of a `ToolsArray`.
For a vector, matrix, or three-dimensional array, `plot` calls `lines`, `heatmap`, or `volume`,
respectively. Volumes require `GLMakie` or `WGLMakie`.

`trajectory(x)`, `trail(x)`, and `kinetic(x)` plot a single variable against time.
For a series of three variables, `trajectory(x)`, `trail(x)`, and `shadows(x)` use the variables
as spatial coordinates. Use `traces(x)` to plot each variable against time.

### Series with units

For axis labels with units, use `plot`, `lines`, `kinetic`, or `trail` for a single variable
and `traces` for several variables. `trajectory` drops the units of a single variable.
[`psth`](recipes.md#PSTH) accepts a single spike train with units.

For spectra with units, use [`plotspectrum`](@ref). With times in seconds or milliseconds,
`spectrum(x)` gives frequencies in `s^-1` or `ms^-1`. For a single spectrum, `plot`, `lines`,
and `spectrumplot` fail with these units but accept `Hz` and `kHz`.

Use `ustripall` before calling `plot` on a matrix with units on the axes alone, or
`trajectory`, `trail`, or `shadows` on three variables with units on the values.
Otherwise these calls fail.

```julia
using TimeseriesTools, Unitful, TimeseriesMakie, CairoMakie
t = (0.05:0.05:10)u"s"
x = cumsum(randn(200, 3); dims = 1)u"m"   # a random walk in space
X = Timeseries(x, t, [:x, :y, :z])
trajectory(ustripall(X))
```

To display exponents as superscripts (`m²`), set `UNITFUL_FANCY_EXPONENTS`.

```julia
ENV["UNITFUL_FANCY_EXPONENTS"] = true
```
