```@meta
CurrentModule = TimeseriesTools
```

# Statistics

These functions measure how a series resembles its own past, how far it moves within a given time, and how
certain an average over trials is. For spike trains, see `fano_factor`, `sttc`, and `stoic` on the
[Spike trains](spiketrains.md) page.

Most of the functions need another package, which you load with `using`:

| Task | Function | Package |
|:---|:---|:---|
| Compute an autocorrelation | `fftacf`, `dotacf` | `Autocorrelations` |
| Find its first zero crossing | `TimeseriesTools.timescale` | `TimeseriesFeatures` |
| Get a mean and its confidence interval | [`bootstrapmean`](@ref) | `Bootstrap` |
| Get a median and its confidence interval | [`bootstrapmedian`](@ref) | `Bootstrap` |
| The same for any other average | [`bootstrapaverage`](@ref) | `Bootstrap` |
| Measure squared displacements over a lag | [`msdist`](@ref) | `Autocorrelations` |
| Measure absolute displacements over a lag | [`madev`](@ref) | none |
| Apply complexity measures | `StateSpaceSet` | `ComplexityMeasures` |

## Autocorrelation

The *autocorrelation* is the correlation between a series and a copy of itself delayed by a *lag*. `fftacf`
computes the autocorrelation at several lags, here for a 1 Hz rhythm in noise:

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

The noise raises the peak at lag zero, but causes only small fluctuations at other lags. The rhythm returns at
every multiple of its period.

- By default, the mean is not subtracted and the result is not normalized. Set both `demean` and `normalize`
  for an autocorrelation that starts at 1.
- Give the lags in samples. The result is a series indexed by lag, in time units.
- `dotacf` gives the same result as `fftacf`. For a few lags, `dotacf` is faster, and for many lags, `fftacf`.
- The series must be regular, with equally spaced time points, and have only one variable.

`TimeseriesTools.timescale` gives the lag at which the autocorrelation first crosses zero. The function needs
[`TimeseriesFeatures`](https://github.com/brendanjohnharris/TimeseriesFeatures.jl):

```@example stats
using TimeseriesFeatures
TimeseriesTools.timescale(y)      # a quarter of the 1 s period
```

The result is `NaN` if the autocorrelation never crosses zero. If the autocorrelation is already negative at a
lag of one sample, the result is the lag at which it rises back to zero.

All three functions need values without units. For a series with units, pass `ustripall(y)`.

## Bootstrap confidence intervals

[`bootstrapmean`](@ref) and [`bootstrapmedian`](@ref) return an average together with its confidence interval.
The *bootstrap* recomputes the average for many random resamples of the values, to see how much the average
varies. Both functions need [`Bootstrap`](https://github.com/juliangehring/Bootstrap.jl). Here, the mean is
taken over 40 trials at each time point:

```@example stats
using Bootstrap
t = 0.01:0.01:1
trials = Timeseries(sin.(2π .* t) .+ randn(100, 40), t, Obs(1:40))
m = bootstrapmean(trials; dims = 2)    # over the second dimension, Obs
m.average[1:3]
```

`m.average` is the mean, and `m.confint` holds the lower and the upper limit of the interval:

```@example stats
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time (s)")
band!(ax, t, vec(m.confint.lower), vec(m.confint.upper);
      alpha = 0.3, label = "95% interval")
lines!(ax, t, vec(m.average); label = "mean of 40 trials")
axislegend(ax)
fig
```

- [`bootstrapaverage`](@ref) does the same for any other average, given as its first argument.
- The functions skip `missing`, `NaN`, and infinite values. If fewer than five values are left, the average
  and both limits are `NaN`, without a warning.
- The values are resampled as if they were independent, which suits trials or subjects. For the time points of
  a single series whose neighboring samples are similar, the interval is too narrow.

## Displacement over a lag

[`msdist`](@ref) gives the *mean-squared displacement*: the average squared difference between samples a given
lag apart. The example is a random walk, sampled at 1 kHz:

```@example stats
Random.seed!(0)
x = Timeseries(cumsum(randn(10000)), 0.0:0.001:9.999)   # a random walk
msdist(x, 1:100)[[1, 10, 100]]            # lags of 1, 10, and 100 samples
```

For a random walk, the mean-squared displacement is proportional to the lag.

[`madev`](@ref) averages the absolute difference instead. The result stays finite for some *heavy-tailed*
processes, in which rare steps are extremely large, such as Lévy flights whose stability index α lies between
1 and 2. For the same random walk:

```@example stats
madev(x, 0.001:0.001:0.1)[[1, 10, 100]]   # the same lags, in seconds
```

- Without lags, `madev` uses every lag from one sampling period to half of the series.
- Both functions return a series indexed by lag, but `msdist` takes the lags in samples, and `madev` in time
  units, as multiples of the sampling period. For lags in samples, write
  `madev(x, (1:100) .* samplingperiod(x))`.
- `msdist` needs `Autocorrelations` and values without units. For a series with units, pass `ustripall(x)`.

## Complexity measures

To apply the estimators of [`ComplexityMeasures`](https://github.com/JuliaDynamics/ComplexityMeasures.jl) to a
series or another `ToolsArray`, first convert the array to a `StateSpaceSet`, the data type of that package:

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
