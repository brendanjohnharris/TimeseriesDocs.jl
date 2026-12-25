```@meta
CurrentModule = TimeseriesToolsSurrogates
```

# Surrogates

!!! note "A separate package"
    Surrogate-data methods are not part of `TimeseriesTools`. They live in
    [TimeseriesToolsSurrogates.jl](https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl),
    which depends on the (relatively heavy) [TimeseriesSurrogates.jl](https://github.com/JuliaDynamics/TimeseriesSurrogates.jl).
    Keeping it out of the core package means `using TimeseriesTools` stays lightweight.

    ```julia
    using Pkg
    Pkg.add(url = "https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl")
    ```

A surrogate is a randomised copy of a data set that preserves some of its properties (its
power spectrum, say, or its distribution of values) while destroying others. Comparing a
statistic on the data with its distribution over surrogates tests whether the data has more
structure than those preserved properties alone can explain.

`TimeseriesToolsSurrogates` re-exports `TimeseriesSurrogates`, so a single import gives both
the standard methods (`RandomShuffle`, `AAFT`, `IAAFT`, …) and the methods added here:

| Method | Input | Preserves |
|---|---|---|
| [`RandomJitter`](@ref) | spike train | the approximate rate |
| [`GammaRenewal`](@ref) | spike train | the mean and variance of the inter-spike intervals |
| [`NDFT`](@ref) | N-dimensional array | the amplitude spectrum, exactly |
| [`NDAAFT`](@ref) | N-dimensional array | the distribution of values, exactly, and the amplitude spectrum, approximately |
| [`NDIAAFT`](@ref) | N-dimensional array | the same, with a closer spectrum found by iteration |
| [`MVFT`](@ref) | matrix (columns are channels) | each column's spectrum and the cross-spectra between columns |

The spectrum of an `NDAAFT` surrogate is within a few percent of the original when the values are close
to Gaussian, but can be 30 to 40% off when they are strongly skewed or heavy-tailed. Use `NDIAAFT` there.

All use the standard interface: `surrogate(x, method)` returns one surrogate.

```@example surr
using TimeseriesTools, TimeseriesToolsSurrogates, Random, Statistics
Random.seed!(0)
t = 0:0.001:20
x = colorednoise(t; α = 1.0) .+ sin.(2π * 8 .* t)
s = surrogate(x, NDAAFT())     # a ToolsArray on the same time axis
dims(s) == dims(x)
```

The surrogate closely follows the power spectrum of the original, 8 Hz peak included, while
its waveform is unrelated:

```@example surr
using CairoMakie, TimeseriesMakie
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10, xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, powerspectrum(x, 0.1)[2:end]; label = "original")
lines!(ax, powerspectrum(s, 0.1)[2:end]; label = "NDAAFT surrogate", linestyle = :dash)
axislegend(ax)
fig
```

For one long series, `AAFT` or `IAAFT` on `parent(x)` is faster. The N-dimensional methods take a time
that grows with the square of the series length: about 0.2 s per surrogate for 20 000 samples, against
a few milliseconds for `AAFT`.

## Several channels

For a recording with several channels, the N-dimensional methods treat the channels as a second
coordinate, so a rhythm in one channel spreads to every channel. Use `MVFT` to keep the spectrum of each
channel and the relations between channels. To break those relations, make a surrogate of each channel
separately:

```@example surr
a = Timeseries(randn(length(t)), t)
X = cat(a, a .+ 0.5 .* randn(length(t)); dims = Var(1:2))    # two related channels
Y = surrogate(X, MVFT())
Z = stack(map(c -> surrogate(c, NDAAFT()), eachslice(X; dims = Var)))
relation(X) = round(cor(X[Var = 1], X[Var = 2]); digits = 2)
relation(X), relation(Y), relation(Z)
```

## Labels and units

When `TimeseriesTools` is also loaded, the methods in the table accept a `SpikeTrain` (the first two) or
a `ToolsArray` (the others), and return the same type with the same metadata. The array methods also
keep the dimensions and units. The spike-train methods need spike times without units, so pass them
`ustripall(st)`.

The methods of `TimeseriesSurrogates` itself take a plain vector without units; `RandomShuffle` and
`IAAFT`, for example, throw an error on a `ToolsArray`. Pass them the values without units, and put the
result back on the time axis with `rebuild`:

```@example surr
y = rebuild(x; data = surrogate(parent(x), IAAFT()))
y isa RegularTimeseries, dims(y) == dims(x)
```

If `x` has units, strip and restore them: `data = surrogate(ustrip.(parent(x)), IAAFT()) * unit(x)`.

## Many surrogates of the same data

`surrogenerator(x, method)` returns a generator, which prepares the calculation once and is faster when
you need many surrogates. Call it to get each one:

```@example surr
sg = surrogenerator(parent(x), RandomFourier())
peaks = [maximum(sg()) for _ in 1:100]    # finish with each surrogate before the next call
maximum(x), extrema(peaks)
```

For a plain array, each call writes over the previous surrogate. To keep several, copy each one with
`copy`.

## Spike trains

For spike trains the two methods differ in how much timing they keep. `RandomJitter` moves
each spike by at least `Δt` plus a half-normal displacement of scale `σ`, so a train stays
correlated with its surrogate at coarse resolution; `GammaRenewal` draws an entirely new
train with matched interval statistics. The [spike time tiling coefficient](spiketrains.md), `sttc`,
measures how synchronous two trains are: near 1 if most spikes have a partner in the other train within
`Δt`, and near 0 for unrelated trains.

```@example surr
using Distributions   # enables gammarenewal
st = gammarenewal(400, 2.0, 0.025)
jit = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))
ren = surrogate(st, GammaRenewal())
sttc(st, jit; Δt = 0.02), sttc(st, ren; Δt = 0.02)
```

## Testing a hypothesis

`SurrogateTest` calculates a statistic for the data and for `n` surrogates, and `pvalue` returns the
fraction of surrogates whose statistic is at least as extreme as that of the data. Here, the null
hypothesis is that `partner` fires independently of `st`. Its surrogates keep the mean and variance of
its intervals, but have new spike times:

```@example surr
partner = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))    # a second, synchronous train
synchrony(z) = sttc(st, z; Δt = 0.02)
test = SurrogateTest(synchrony, partner, GammaRenewal(); n = 500)
pvalue(test; tail = :right)    # 0.0: no surrogate reaches the value for the data
```

`tail = :right` counts the surrogates that reach or exceed the value for the data; the default, `:left`,
counts those at or below that value.

With `RandomJitter`, the null hypothesis is that only the approximate timing of the spikes matters. Here,
each surrogate moves every spike by at least 20 ms:

```@example surr
jitter = RandomJitter(; Δt = 0.02, σ = 0.02)
test = SurrogateTest(synchrony, partner, jitter; n = 500)
pvalue(test; tail = :right)
```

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
