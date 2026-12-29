```@meta
CurrentModule = TimeseriesToolsSurrogates
```

# Surrogates

A *surrogate* is a randomized copy of a recording that preserves selected properties.
For example, the samples can occur in a different order while the dominant frequency stays the same.

[TimeseriesToolsSurrogates](https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl) extends [TimeseriesSurrogates](https://github.com/JuliaDynamics/TimeseriesSurrogates.jl) to labeled arrays and spike trains.
Install the package by URL.

```julia
using Pkg
url = "https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl"
Pkg.add(url = url)
```

## One series

The series `x` contains an 8 Hz tone in pink noise.
[`NDAAFT`](@ref) randomizes the Fourier phases, then reorders the original sample values to match the ranks of the randomized series.

```@example surr
using TimeseriesTools, TimeseriesToolsSurrogates, Random, Statistics
Random.seed!(0)
t = 0:0.001:20
x = colorednoise(t; α = 1.0) .+ sin.(2π * 8 .* t)
s = surrogate(x, NDAAFT())     # a series on the same time axis
dims(s) == dims(x)
```

The surrogate has the same time axis and distribution of values as `x`.
Reordering changes the Fourier amplitudes, so compare the [power spectra](spectra.md) of the two series.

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

Both spectra have a peak at 8 Hz, although the power at individual frequencies differs.
Check the agreement particularly for series with skewed distributions or extreme values.

To preserve the Fourier amplitudes at the expense of changing sample values, use [`NDFT`](@ref).
[`NDIAAFT`](@ref) alternates between matching the Fourier amplitudes and restoring the original sample values.

All three methods transform arrays along every dimension.
With `TimeseriesTools` loaded, the result for a `ToolsArray` retains the dimensions, units, and metadata.
Integer values become floating-point numbers.

## Several channels

For a recording with one channel per column, [`MVFT`](@ref) adds the same random phase to all channels at each frequency.
The Fourier amplitudes and the phase differences between channels stay the same, preserving both the individual spectra and the cross-spectra.

To randomize the channels independently, generate a surrogate of each column separately.
Here we compare the correlations between two channels before and after each operation.

```@example surr
a = Timeseries(randn(length(t)), t)
b = a .+ 0.5 .* randn(length(t))
X = cat(a, b; dims = Var(1:2))      # two related channels
Y = surrogate(X, MVFT())            # both channels together
Z = stack(map(c -> surrogate(c, NDAAFT()), eachslice(X; dims = Var)))
relation(X) = round(cor(X[Var = 1], X[Var = 2]); digits = 2)
relation(X), relation(Y), relation(Z)
```

The correlation stays at about 0.89 in the `MVFT` surrogate and falls to nearly zero in the independent surrogates.
Passing the entire matrix to `NDAAFT` would mix the channels, since the Fourier transform would also run along the channel axis.

## Testing a hypothesis

To test for synchrony between two [spike trains](spiketrains.md), compare their synchrony with that of independent trains.
We construct a pair of synchronous trains by shifting each spike of `st` a short time forward or backward.
The [spike-time tiling coefficient](spiketrains.md#Pairwise-similarity) measures synchrony within 20 ms on either side of each spike.

```@example surr
using Distributions                  # needed for gammarenewal
st = gammarenewal(400, 2.0, 0.025)   # a train of 400 spikes
partner = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))
synchrony(z) = sttc(st, z; Δt = 0.02)
synchrony(partner)
```

The coefficient is 1 for this pair.
Under the null hypothesis, the spikes in `partner` occur independently of those in `st`.

Keep `st` fixed and use [`GammaRenewal`](@ref) to generate 500 surrogates of `partner`, each with the original number of spikes.
The intervals between spikes are independent draws from a gamma distribution fitted to the mean and variance of the intervals in `partner`.

```@example surr
test = SurrogateTest(synchrony, partner, GammaRenewal(); n = 500)
pvalue(test; tail = :right)
```

With `tail = :right`, `pvalue` gives the fraction of surrogates with a coefficient at least as high as the observed value.
The result `0.0` means that none of the 500 surrogates reached the observed synchrony.
The default, `tail = :left`, counts values at or below the observed value.

### Jittering the spikes

A second test preserves the approximate timing of the spikes in `partner`.
[`RandomJitter`](@ref) shifts each spike in a random direction by at least `Δt`.
The additional shift is the absolute value of a normal random number with mean zero and standard deviation `σ`.

For the original pair we used a minimum shift of 2 ms.
For the surrogates of `partner`, increase the minimum to 20 ms.

```@example surr
jitter = RandomJitter(; Δt = 0.02, σ = 0.02)
test = SurrogateTest(synchrony, partner, jitter; n = 500)
pvalue(test; tail = :right)
```

Again, none of the surrogates reached the observed synchrony.

Both methods return a spike train with the original time unit.
For spike times in milliseconds, give `Δt` and `σ` in milliseconds as plain numbers, e.g., `RandomJitter(; Δt = 20, σ = 20)`.

## Methods for plain vectors

`TimeseriesToolsSurrogates` also exports methods from `TimeseriesSurrogates`, including `AAFT`, `IAAFT`, and `RandomShuffle`.
Some of these methods can fail on a `ToolsArray`. Pass the underlying vector and restore the time axis with `rebuild`.

```@example surr
y = rebuild(x; data = surrogate(parent(x), IAAFT()))
y isa RegularTimeseries, dims(y) == dims(x)
```

For values with units, load `Unitful` and use `data = surrogate(ustrip.(parent(x)), IAAFT()) * unit(x)`.

### Generating many surrogates

`surrogenerator` prepares the calculation once and returns a function that generates a new surrogate on each call.
For the 8 Hz recording, use `RandomFourier` to randomize the phases 100 times while keeping the Fourier amplitudes.

```@example surr
sg = surrogenerator(parent(x), RandomFourier())
peaks = [maximum(sg()) for _ in 1:100]
maximum(x), extrema(peaks)
```

The maximum of `x` (about 4.5) lies within the range of the surrogate maxima.
Every `NDAAFT` surrogate would have the same maximum as `x`, since that method reorders the original samples.

Each call to `sg()` overwrites the previous vector. Use `copy(sg())` if you need to keep an entire surrogate.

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
