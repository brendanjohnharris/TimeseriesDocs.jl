```@meta
CurrentModule = TimeseriesTools
```

# Statistics

## Autocorrelation

`fftacf` and `dotacf` from `Autocorrelations` take lags in samples and return a series
indexed by lag in time units. For a regular univariate series sampled every 0.01 s,
300 samples correspond to 3 s.

```@example stats
using TimeseriesTools, Autocorrelations, Random
Random.seed!(0)
t = 0:0.01:60
y = Timeseries(sin.(2π .* t) .+ randn(length(t)), t)    # 1 Hz in noise
r = fftacf(y, 0:300; demean = true, normalize = true)   # lags up to 3 s

using CairoMakie, TimeseriesMakie
lines(times(r), collect(r);
      axis = (; xlabel = "Lag (s)", ylabel = "Autocorrelation"))
```

The peaks 1 s apart reflect the 1 Hz oscillation, while the noise contributes mainly
at lag zero. Both keywords default to `false`. Set `demean = true` to subtract the mean
and `normalize = true` to divide by the value at lag zero. For a short list of lags,
`dotacf` computes the same statistic directly.

Load [`TimeseriesFeatures`](https://github.com/brendanjohnharris/TimeseriesFeatures.jl)
to estimate the first zero crossing of the autocorrelation.

```@example stats
using TimeseriesFeatures
TimeseriesTools.timescale(y)      # a quarter of the 1 s period
```

`TimeseriesTools.timescale` finds the first downward crossing, or the first upward
crossing if the autocorrelation is negative at lag one. Without a crossing the result
is `NaN`. All three functions require values without units, so pass `ustripall(y)`
for a series with units.

## Bootstrap confidence intervals

With [`Bootstrap`](https://github.com/juliangehring/Bootstrap.jl) loaded,
[`bootstrapmean`](@ref) estimates a confidence interval for the mean by resampling
observations along `dims`. Choose a dimension of independent observations, here the
40 trials at each time point. Resampling positively correlated time points
independently can give intervals that are too narrow.

```@example stats
using Bootstrap
t = 0.01:0.01:1
trials = Timeseries(sin.(2π .* t) .+ randn(100, 40), t, Obs(1:40))
m = bootstrapmean(trials; dims = 2)    # over the second dimension, Obs
m.average[1:3]
```

The band shows the default 95% interval around the trial mean.

```@example stats
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)")
band!(ax, t, vec(m.confint.lower), vec(m.confint.upper);
      alpha = 0.3, label = "95% interval")
lines!(ax, t, vec(m.average); label = "mean of 40 trials")
axislegend(ax)
fig
```

Use [`bootstrapmedian`](@ref) for the median or pass a statistic as the first argument
of [`bootstrapaverage`](@ref). All three functions exclude `missing`, `NaN`, and infinite
values. If fewer than five observations remain, the estimate and both limits are `NaN`.

## Displacement over a lag

[`msdist`](@ref) averages the squared difference between samples a given lag apart.
For this random walk, the expected squared displacement grows linearly with lag.
Load `Autocorrelations` and pass lags in samples, stripping any units with `ustripall(x)`.

```@example stats
Random.seed!(0)
x = Timeseries(cumsum(randn(10000)), 0.0:0.001:9.999)   # a random walk
msdist(x, 1:100)[[1, 10, 100]]            # lags of 1, 10, and 100 samples
```

[`madev`](@ref) averages the absolute difference, which can have a finite expectation
even when the variance diverges. For a regular series, pass lags in time units,
e.g., `(1:100) .* samplingperiod(x)` for the same lags as above.

```@example stats
madev(x, 0.001:0.001:0.1)[[1, 10, 100]]   # the same lags, in seconds
```

## Complexity measures

Convert a `ToolsArray` to a `StateSpaceSet` to use the estimators in
[`ComplexityMeasures`](https://github.com/JuliaDynamics/ComplexityMeasures.jl).

```julia
using ComplexityMeasures
StateSpaceSet(x)
```

## Reference

```@docs
bootstrapaverage
bootstrapmean
bootstrapmedian
madev
msdist
```
