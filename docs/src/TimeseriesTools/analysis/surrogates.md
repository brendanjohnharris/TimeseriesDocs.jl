```@meta
CurrentModule = TimeseriesToolsSurrogates
```

# Surrogates

A *surrogate* is a randomized copy of your data that keeps some properties, such as the power spectrum or the
distribution of values, and destroys others. Surrogates let you test whether the kept properties alone can
explain a result: compute a statistic for the data and for many surrogates, and see whether the data stand out.

The methods are in a separate package,
[TimeseriesToolsSurrogates.jl](https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl). Install the
package by its address:

```julia
using Pkg
url = "https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl"
Pkg.add(url = url)
```

`TimeseriesToolsSurrogates` depends on the relatively heavy
[TimeseriesSurrogates.jl](https://github.com/JuliaDynamics/TimeseriesSurrogates.jl). As a separate package, it
does not slow down `using TimeseriesTools`.

Choose a method by the properties that the surrogates should keep:

| Data | Kept properties | Method |
|:---|:---|:---|
| Series or N-dimensional array | Amplitude spectrum, exactly | [`NDFT`](@ref) |
| Series or N-dimensional array | Distribution of values, exactly, and amplitude spectrum, approximately | [`NDAAFT`](@ref) |
| Series or N-dimensional array | The same, with a closer spectrum found by iteration | [`NDIAAFT`](@ref) |
| Matrix with one channel per column | Spectrum of each channel, and cross-spectra between channels | [`MVFT`](@ref) |
| Spike train | Approximate rate | [`RandomJitter`](@ref) |
| Spike train | Mean and variance of the intervals between spikes, on average | [`GammaRenewal`](@ref) |

The *amplitude spectrum* is the strength of each frequency in the data. The *cross-spectra* describe how two
channels are related at each frequency.

## One series

`surrogate(x, method)` returns one surrogate, whatever the method. The example is an 8 Hz rhythm in noise:

```@example surr
using TimeseriesTools, TimeseriesToolsSurrogates, Random, Statistics
Random.seed!(0)
t = 0:0.001:20
x = colorednoise(t; α = 1.0) .+ sin.(2π * 8 .* t)
s = surrogate(x, NDAAFT())     # a series on the same time axis
dims(s) == dims(x)
```

The surrogate closely follows the power spectrum of the original, 8 Hz peak included, while its waveform is
unrelated:

```@example surr
using CairoMakie, TimeseriesMakie
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, powerspectrum(x, 0.1)[2:end]; label = "original")
lines!(ax, powerspectrum(s, 0.1)[2:end]; label = "NDAAFT surrogate",
       linestyle = :dash)
axislegend(ax)
fig
```

- With `TimeseriesTools` loaded, the methods in the table return the same type as their input (`ToolsArray` or
  `SpikeTrain`), with the same metadata and units. The methods for arrays also keep the dimensions. Integers
  become floating-point numbers.
- The spectrum of an `NDAAFT` surrogate is within a few percent of the original if the values are close to
  Gaussian. If they are strongly skewed or *heavy-tailed*, with rare but extreme values, the spectrum can be
  30 to 40% off. Use `NDIAAFT` in that case.
- For one long series, `AAFT` or `IAAFT` is faster (see [Methods for plain vectors](#Methods-for-plain-vectors)).
  The time of the N-dimensional methods grows with the square of the series length: about 0.2 s per surrogate
  for 20 000 samples, against a few milliseconds for `AAFT`.

## Several channels

For a recording with several channels, first decide whether the surrogates should keep the relations between
the channels:

- To keep the relations, use `MVFT`, which also keeps the spectrum of each channel.
- To break the relations, make a surrogate of each channel separately.

Do not use `NDFT`, `NDAAFT`, or `NDIAAFT` on the whole recording. These methods treat the channels as a second
coordinate, so a rhythm in one channel spreads to every channel.

The example has two related channels, and compares their correlation in the data and in both kinds of
surrogates:

```@example surr
a = Timeseries(randn(length(t)), t)
b = a .+ 0.5 .* randn(length(t))
X = cat(a, b; dims = Var(1:2))      # two related channels
Y = surrogate(X, MVFT())            # both channels together
Z = stack(map(c -> surrogate(c, NDAAFT()), eachslice(X; dims = Var)))
relation(X) = round(cor(X[Var = 1], X[Var = 2]); digits = 2)
relation(X), relation(Y), relation(Z)
```

The correlation is the same in the `MVFT` surrogate, and close to 0 in the separate surrogates.

## Testing a hypothesis

To test whether the data stand out, first choose a *statistic*: one number that measures the effect. Then choose
a method whose surrogates represent the *null hypothesis*: the simpler explanation that you want to rule out.

Here, the question is whether two neurons fire together. The first neuron has the spike train `st`. The second
has the train `partner`, a copy of `st` with each spike moved by a few milliseconds.

- The statistic is the [spike-time tiling coefficient](spiketrains.md), `sttc`, which measures how synchronous
  two trains are. The value is near 1 if most spikes have a match in the other train within `Δt`, here 20 ms,
  and near 0 for unrelated trains.
- The null hypothesis is that `partner` fires independently of `st`. The surrogates of `partner` therefore
  have intervals with the same mean and variance, on average, but new spike times.

```@example surr
using Distributions                  # needed for gammarenewal
st = gammarenewal(400, 2.0, 0.025)   # a train of 400 spikes
partner = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))
synchrony(z) = sttc(st, z; Δt = 0.02)
test = SurrogateTest(synchrony, partner, GammaRenewal(); n = 500)
pvalue(test; tail = :right)
```

`SurrogateTest` computes the statistic for the data and for `n` surrogates. `pvalue` returns the fraction of
surrogates whose statistic is at least as extreme as that of the data. The result 0.0 means that no surrogate
reaches the value for the data: the two neurons fire together more often than independent neurons would.

`tail = :right` counts the surrogates that reach or exceed the value for the data. The default, `:left`,
counts those at or below that value.

## Many surrogates of the same data

For many surrogates of the same data, create a *generator* with `surrogenerator(x, method)`. The generator
prepares the computation once, which is faster, and returns a new surrogate at each call. The example compares
the largest value of `x` with those of 100 surrogates from `RandomFourier`, which keeps the spectrum:

```@example surr
sg = surrogenerator(parent(x), RandomFourier())
peaks = [maximum(sg()) for _ in 1:100]
maximum(x), extrema(peaks)
```

The largest value of `x` lies within the range of the surrogates, so the spectrum alone can explain a peak of
this size.

For a plain array, as here, each call writes over the previous surrogate. Finish with each surrogate before
the next call, or keep it with `copy`.

## Spike trains

The two methods for spike trains differ in how much of the timing they keep:

- `RandomJitter` moves each spike by at least `Δt`. The rest of the move is *half-normal*: the absolute value of
  a normal random number with standard deviation `σ`. The surrogate stays correlated with the data at coarse
  resolution.
- `GammaRenewal` draws an entirely new train with the same number of spikes. The intervals come from a gamma
  distribution that has the mean and variance of the original intervals.

```@example surr
jit = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))
ren = surrogate(st, GammaRenewal())
sttc(st, jit; Δt = 0.02), sttc(st, ren; Δt = 0.02)
```

At a resolution of 20 ms, the jittered train still matches the data, while the new train is unrelated.

In a test, `RandomJitter` represents the null hypothesis that only the approximate timing of the spikes
matters. Here, each surrogate of `partner` moves every spike by at least 20 ms:

```@example surr
jitter = RandomJitter(; Δt = 0.02, σ = 0.02)
test = SurrogateTest(synchrony, partner, jitter; n = 500)
pvalue(test; tail = :right)
```

Again, no surrogate reaches the value for the data, so the approximate timing alone does not explain the synchrony.

The surrogates keep the units of the spike times. Give `Δt` and `σ` as plain numbers in the same unit, such as
`RandomJitter(; Δt = 2, σ = 5)` for spike times in milliseconds.

## Methods for plain vectors

`TimeseriesToolsSurrogates` also exports the methods of `TimeseriesSurrogates`, such as `RandomShuffle`,
`AAFT`, and `IAAFT`. These methods take a plain vector without units. On a `ToolsArray`, some of them (for
example, `RandomShuffle` and `IAAFT`) throw an error. Pass the values, `parent(x)`, and put the result back on
the time axis with `rebuild`:

```@example surr
y = rebuild(x; data = surrogate(parent(x), IAAFT()))
y isa RegularTimeseries, dims(y) == dims(x)
```

If `x` has units, remove and restore them: `data = surrogate(ustrip.(parent(x)), IAAFT()) * unit(x)`.

## Reference

```@docs
RandomJitter
GammaRenewal
NDFT
NDAAFT
NDIAAFT
MVFT
phaserand!
nansubarray
```
