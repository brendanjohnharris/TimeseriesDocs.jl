```@meta
CurrentModule = TimeseriesTools
```

# Statistics

## Autocorrelation

The autocorrelation measures how closely a series resembles a copy delayed by a given time, or *lag*.
The signal contains a 1 Hz oscillation in noise.

```@example stats
using TimeseriesTools, Autocorrelations, Random
Random.seed!(0)
t = 0:0.01:60
y = Timeseries(sin.(2π .* t) .+ randn(length(t)), t)    # 1 Hz in noise
r = fftacf(y, 0:300; demean = true, normalize = true)   # lags up to 3 s

extrema(times(r))
```

`fftacf` takes lags in samples and returns a series indexed by lag in time units.
At 100 samples per second, a lag of 300 samples corresponds to 3 s.

```@example stats
using CairoMakie, TimeseriesMakie
lines(times(r), collect(r);
      axis = (; xlabel = "Lag (s)", ylabel = "Autocorrelation"))
```

The peaks recur at intervals of one second, the period of the oscillation.
The noise contributes mainly to the sharp peak at lag zero.

Set `demean = true` to subtract the mean before computing the autocorrelation and `normalize = true` to divide by the value at lag zero.
Both default to `false`.
For a short list of lags, `dotacf` computes the same quantity with dot products.
Both functions take one regularly sampled series at a time. For values with units, pass `ustripall(y)`.

### First zero crossing

Load [TimeseriesFeatures](https://github.com/brendanjohnharris/TimeseriesFeatures.jl) to estimate the lag at which the autocorrelation first crosses zero.
For a series with units, remove them with `ustripall` before estimating the crossing.

```@example stats
using TimeseriesFeatures
TimeseriesTools.timescale(y)
```

The first crossing occurs at about 0.25 s, a quarter of the period.
`TimeseriesTools.timescale` finds the first downward crossing unless the autocorrelation is negative at a lag of one sample.
In that case the function finds the first upward crossing. If there is no crossing, the result is `NaN`.

## Bootstrap confidence intervals

The example below has 40 independent trials, one per column.
To estimate a confidence interval for the mean at each time point, load [Bootstrap](https://github.com/juliangehring/Bootstrap.jl) and pass `dims = 2` to [`bootstrapmean`](@ref).

```@example stats
using Bootstrap
t = 0.01:0.01:1
trials = Timeseries(sin.(2π .* t) .+ randn(100, 40), t, Obs(1:40))
m = bootstrapmean(trials; dims = 2)    # over the second dimension, Obs
m.average[1:3]
```

At each time point, `bootstrapmean` repeatedly resamples the 40 values and computes the mean of each resample.
The limits in `m.confint` give a 95% confidence interval by default.

```@example stats
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)")
band!(ax, t, vec(m.confint.lower), vec(m.confint.upper);
      alpha = 0.3, label = "95% interval")
lines!(ax, t, vec(m.average); label = "mean of 40 trials")
axislegend(ax)
fig
```

The band gives a separate interval for each point on the mean curve.
Choose a dimension of independent observations for `dims`.
Resampling consecutive time points independently can give intervals that are too narrow if neighboring values are positively correlated.

Use [`bootstrapmedian`](@ref) for the median or pass a statistic as the first argument to [`bootstrapaverage`](@ref).
All three functions skip `missing`, `NaN`, and infinite values.
If fewer than five observations remain, the estimate and both limits are `NaN`.

## Displacement over a lag

[`msdist`](@ref) averages the squared differences between samples a given lag apart.
Load `Autocorrelations` and give the lags in samples. For values with units, pass `ustripall(x)`.

```@example stats
Random.seed!(0)
x = Timeseries(cumsum(randn(10000)), 0.0:0.001:9.999)   # a random walk
msdist(x, 1:100)[[1, 10, 100]]            # lags of 1, 10, and 100 samples
```

For this random walk, the expected squared displacement grows in proportion to the number of steps.
A hundred steps span 0.1 s, the last lag in the result.

[`madev`](@ref) averages the absolute differences, which can have a finite mean even when the variance diverges.
For a regularly sampled series, give the lags in time units.

```@example stats
madev(x, 0.001:0.001:0.1)[[1, 10, 100]]   # the same lags, in seconds
```

To convert lags in samples to times, use `(1:100) .* samplingperiod(x)`.
`madev` rounds each lag to the nearest sample.

## Complexity measures

To use the estimators in [ComplexityMeasures](https://github.com/JuliaDynamics/ComplexityMeasures.jl), convert the time series or other `ToolsArray` to a `StateSpaceSet`.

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
