```@meta
CurrentModule = TimeseriesToolsSurrogates
```

# Surrogates

How can we shuffle a recording without losing the peak in its power spectrum?
A *surrogate* is a randomized copy of your data. You choose the method according to which properties you'd like to keep.

First install [TimeseriesToolsSurrogates](https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl) by its URL.

```julia
using Pkg
url = "https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl"
Pkg.add(url = url)
```

## One series

Let's start with an 8 Hz tone in pink noise.
[`NDAAFT`](@ref) rearranges the values of our recording so that the surrogate has approximately the same spectrum.

```@example surr
using TimeseriesTools, TimeseriesToolsSurrogates, Random, Statistics
Random.seed!(0)
t = 0:0.001:20
x = colorednoise(t; α = 1.0) .+ sin.(2π * 8 .* t)
s = surrogate(x, NDAAFT())     # a series on the same time axis
dims(s) == dims(x)
```

Let's plot the two spectra on top of each other.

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

You can still see the peak at 8 Hz in the dashed curve.

To preserve the Fourier amplitudes, use [`NDFT`](@ref).
You'll generally get different sample values.
[`NDIAAFT`](@ref) alternates between matching the amplitudes and restoring the original values.

All three methods work on arrays of any dimension.
With `TimeseriesTools` loaded they preserve the dimensions, units, and metadata of a `ToolsArray`.
Integer values are converted to floating point.

## Several channels

To preserve the correlation between two signals, put them in the columns of a matrix and use [`MVFT`](@ref).
It adds the same random phase to both channels at each frequency, preserving their spectra and cross-spectrum.
To randomize the channels independently, generate a surrogate for each one separately.

```@example surr
a = Timeseries(randn(length(t)), t)
b = a .+ 0.5 .* randn(length(t))
X = cat(a, b; dims = Var(1:2))      # two related channels
Y = surrogate(X, MVFT())            # both channels together
Z = stack(map(c -> surrogate(c, NDAAFT()), eachslice(X; dims = Var)))
relation(X) = round(cor(X[Var = 1], X[Var = 2]); digits = 2)
relation(X), relation(Y), relation(Z)
```

Compare the three correlations. `Y` retains the correlation of `X`, while the correlation in `Z` is close to zero.
Applying `NDAAFT` to `X` directly would transform along *both* axes, including the channel axis.

## Testing a hypothesis

Let's use surrogates to test how often two neurons fire together.
We'll make a pair of [spike trains](spiketrains.md) by shifting each spike of the first train a few milliseconds in either direction.
We can measure their synchrony with the [spike-time tiling coefficient](spiketrains.md#Pairwise-similarity), using a window of 20 ms on either side of a spike.

```@example surr
using Distributions                  # needed for gammarenewal
st = gammarenewal(400, 2.0, 0.025)   # a train of 400 spikes
partner = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))
synchrony(z) = sttc(st, z; Δt = 0.02)
synchrony(partner)
```

How large a coefficient would we get if the second neuron fired independently?
We'll keep `st` fixed and use [`GammaRenewal`](@ref) to generate 500 new trains.
Each train has as many spikes as `partner`. The intervals are drawn independently from a gamma distribution fitted to the mean and variance of the intervals in `partner`.

```@example surr
test = SurrogateTest(synchrony, partner, GammaRenewal(); n = 500)
pvalue(test; tail = :right)
```

With `tail = :right`, `pvalue` gives the fraction of surrogates that scored at least as high as `partner`.
Here we get 0.0, so none of the 500 did.
The default, `tail = :left`, counts scores at or below the observed value.

### Jittering the spikes

What if we keep the approximate timing of the spikes?
We can repeat the test with [`RandomJitter`](@ref), the same method we used to make `partner`.
This time we'll move each spike by at least 20 ms.
The extra distance is the absolute value of a normal random number with mean zero and standard deviation `σ`.

```@example surr
jitter = RandomJitter(; Δt = 0.02, σ = 0.02)
test = SurrogateTest(synchrony, partner, jitter; n = 500)
pvalue(test; tail = :right)
```

For spike times with units, pass `Δt` and `σ` as plain numbers in the time unit of the recording.
For example, use `Δt = 20` for a minimum shift of 20 ms if the times are in milliseconds.

## Methods for plain vectors

You can also use the methods from [TimeseriesSurrogates](https://github.com/JuliaDynamics/TimeseriesSurrogates.jl), such as `AAFT`, `IAAFT`, and `RandomShuffle`.
Some of these fail on a `ToolsArray`. Give them a plain vector and use `rebuild` to put the times back.

```@example surr
y = rebuild(x; data = surrogate(parent(x), IAAFT()))
y isa RegularTimeseries, dims(y) == dims(x)
```

For values with units, strip and restore the units as well, e.g. `surrogate(ustrip.(parent(x)), IAAFT()) * unit(x)` with `Unitful` loaded.

### Generating many surrogates

If you're making many surrogates of the same recording, you can reuse the setup with `surrogenerator`.
Let's randomize the Fourier phases of our original signal 100 times and see how the maximum value changes.

```@example surr
sg = surrogenerator(parent(x), RandomFourier())
peaks = [maximum(sg()) for _ in 1:100]
maximum(x), extrema(peaks)
```

The generator reuses the same vector on each call. Here we only keep the maximum.
To keep a whole surrogate, use `copy(sg())`.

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
