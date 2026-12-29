```@meta
CurrentModule = TimeseriesTools
```

# Statistics

## Autocorrelation

A 1 Hz tone repeats after one second. Let's see how closely the signal repeats when we add noise.
We'll use `fftacf` from `Autocorrelations` to calculate the autocorrelation for lags of up to three seconds.

```@example stats
using TimeseriesTools, Autocorrelations, Random
Random.seed!(0)
t = 0:0.01:60
y = Timeseries(sin.(2π .* t) .+ randn(length(t)), t)    # 1 Hz in noise
r = fftacf(y, 0:300; demean = true, normalize = true)   # lags up to 3 s

extrema(times(r))
```

We gave the lags in samples. Have a look at the times in `r`.
At 100 samples per second, the last lag is 3 s.

```@example stats
using CairoMakie, TimeseriesMakie
lines(times(r), collect(r);
      axis = (; xlabel = "Lag (s)", ylabel = "Autocorrelation"))
```

Notice how the peaks recur at intervals of one second.
We set `demean = true` to subtract the mean and `normalize = true` to divide by the value at lag zero.
Both are `false` by default.

You can also use `dotacf` to compute the autocorrelation directly with dot products.
Both functions take one regularly sampled series at a time. Strip units from the values first with `ustripall(y)`.

### First zero crossing

The curve crosses zero about a quarter of a second into the plot.
With `TimeseriesFeatures` loaded you can find this lag with `TimeseriesTools.timescale`.

```@example stats
using TimeseriesFeatures
TimeseriesTools.timescale(y)
```

If the autocorrelation is negative at the first nonzero lag, `timescale` looks for the first upward crossing.
If there's no crossing you get `NaN`.

## Bootstrap confidence intervals

Suppose we repeat a measurement 40 times.
To estimate a confidence interval for the mean at each time point, load `Bootstrap` and use [`bootstrapmean`](@ref).
We'll put the trials in columns, so we want to average over the second dimension.

```@example stats
using Bootstrap
t = 0.01:0.01:1
trials = Timeseries(sin.(2π .* t) .+ randn(100, 40), t, Obs(1:40))
m = bootstrapmean(trials; dims = 2)    # over the second dimension, Obs
m.average[1:3]
```

The bootstrap resamples the trials and recomputes the mean many times.
Let's draw the 95% confidence interval as a band around the mean.

```@example stats
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)")
band!(ax, t, vec(m.confint.lower), vec(m.confint.upper);
      alpha = 0.3, label = "95% interval")
lines!(ax, t, vec(m.average); label = "mean of 40 trials")
axislegend(ax)
fig
```

You can use [`bootstrapmedian`](@ref) for the median or pass your own function as the first argument to [`bootstrapaverage`](@ref).
All three skip missing and nonfinite values. With fewer than five values left you'll get `NaN` for the estimate and both limits.

!!! note
    The bootstrap here treats the observations as independent.
    If you resample consecutive time points of a single recording, positive correlations between them can make the interval too narrow.

## Displacement over a lag

How far does a random walk move in 100 steps?
With `Autocorrelations` loaded you can use [`msdist`](@ref) to average the squared differences between samples a given number of steps apart.
Use values without units.

```@example stats
Random.seed!(0)
x = Timeseries(cumsum(randn(10000)), 0.0:0.001:9.999)   # a random walk
msdist(x, 1:100)[[1, 10, 100]]            # lags of 1, 10, and 100 samples
```

The expected squared displacement of this walk grows in proportion to the number of steps.
To average the absolute differences instead, use [`madev`](@ref).
This time we give the lags in seconds.

```@example stats
madev(x, 0.001:0.001:0.1)[[1, 10, 100]]   # the same lags, in seconds
```

To convert lags in samples to times, multiply them by `samplingperiod(x)`.
`madev` rounds these times to the nearest sample.

## Complexity measures

To use the estimators in [ComplexityMeasures](https://github.com/JuliaDynamics/ComplexityMeasures.jl), you can convert a `ToolsArray` to a `StateSpaceSet`.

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
