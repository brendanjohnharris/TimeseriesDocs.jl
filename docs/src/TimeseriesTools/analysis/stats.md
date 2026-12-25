```@meta
CurrentModule = TimeseriesTools
```

# Statistics

Statistical helpers for time series. Spike-train statistics (`fano_factor`, `sttc`,
`stoic`) are on the [Spike trains](spiketrains.md) page.

## Displacement over a lag

[`msdist`](@ref) is the mean-squared displacement: the average squared difference between
samples a given lag apart. [`madev`](@ref) averages the absolute difference instead, so it stays
finite for some heavy-tailed processes (e.g. Lévy flights with 1 < α < 2). `msdist` needs
`Autocorrelations` to be loaded.

Both return a series indexed by lag. `madev` takes the lags in time units, as multiples of the
sampling period, but `msdist` counts them in samples:

```@example stats
using TimeseriesTools, Autocorrelations, Random
Random.seed!(0)
x = Timeseries(cumsum(randn(10000)), 0.0:0.001:9.999)   # a random walk
madev(x, 0.001:0.001:0.1)[[1, 10, 100]]      # lags of 1, 10, and 100 ms
```

```@example stats
msdist(x, 1:100)[[1, 10, 100]]      # the same lags, in samples
```

For a random walk, the mean-squared displacement is proportional to the lag.

Without lags, `madev` uses every lag from one sampling period to half of the series. For lags in samples,
write `madev(x, (1:100) .* samplingperiod(x))`.

```@docs
madev
msdist
```

## Autocorrelation

With `Autocorrelations` loaded, its functions `fftacf` and `dotacf` accept a regular univariate
series. They return the same result, indexed by lag: `fftacf` is faster for many lags, and `dotacf` for a
few. Lags are counted in samples. By default the mean is not subtracted and the result is not
normalized, so set both keywords for an autocorrelation that starts at 1:

```@example stats
using CairoMakie, TimeseriesMakie
t = 0:0.01:60
y = Timeseries(sin.(2π .* t) .+ randn(length(t)), t)   # 1 Hz rhythm in noise
r = fftacf(y, 0:300; demean = true, normalize = true)
lines(times(r), collect(r);
      axis = (; xlabel = "Lag (s)", ylabel = "Autocorrelation"))
```

The noise adds to lag zero and only small fluctuations elsewhere, while the rhythm returns at every
multiple of its period.

`TimeseriesTools.timescale` returns the lag at which the autocorrelation first crosses zero. The
method comes with [TimeseriesFeatures.jl](https://github.com/brendanjohnharris/TimeseriesFeatures.jl),
which must be loaded:

```@example stats
using TimeseriesFeatures
TimeseriesTools.timescale(y)      # a quarter of the 1 s period
```

`msdist`, `fftacf`, `dotacf`, and `TimeseriesTools.timescale` need values without units, so pass
`ustripall(x)` for a series with units.

## Bootstrap confidence intervals

With [`Bootstrap`](https://github.com/juliangehring/Bootstrap.jl) loaded, [`bootstrapmean`](@ref)
and [`bootstrapmedian`](@ref) return an average together with its confidence interval.
[`bootstrapaverage`](@ref) does the same for any other average. Here, the average is taken over
40 trials at each time point:

```@example stats
using Bootstrap
t = 0.01:0.01:1
trials = Timeseries(sin.(2π .* t) .+ randn(100, 40), t, Obs(1:40))
m = bootstrapmean(trials; dims = 2)
m.average[1:3]
```

```@example stats
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)")
band!(ax, t, vec(m.confint.lower), vec(m.confint.upper);
      alpha = 0.3, label = "95% interval")
lines!(ax, t, vec(m.average); label = "mean of 40 trials")
axislegend(ax)
fig
```

At least five values are needed. With fewer, the average and both limits are `NaN`, without a warning.

The values are resampled as if they were independent, which suits trials or subjects. For the
time points of a single series whose neighboring samples are similar, the interval is too narrow.

```@docs
bootstrapaverage
bootstrapmean
bootstrapmedian
```

## Complexity measures

Loading [`ComplexityMeasures`](https://github.com/JuliaDynamics/ComplexityMeasures.jl)
lets its `StateSpaceSet` be built from a `ToolsArray`, so the estimators of that package
can be applied to the package's arrays after that conversion.
