```@meta
CurrentModule = TimeseriesToolsSurrogates
```

# Surrogates

A *surrogate* is a randomized copy of the data that preserves selected properties.
For example, to test whether two neurons fire together more often than expected from
their firing rates, compare their synchrony with that of independent spike trains
with the same mean rates.

[TimeseriesToolsSurrogates.jl](https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl)
extends [TimeseriesSurrogates.jl](https://github.com/JuliaDynamics/TimeseriesSurrogates.jl)
to labeled arrays and spike trains.

```julia
using Pkg
url = "https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl"
Pkg.add(url = url)
```

| Data | Method | Preserved properties |
|:---|:---|:---|
| Series or array | [`NDFT`](@ref) | Fourier amplitudes |
| Series or array | [`NDAAFT`](@ref) | Distribution of values and approximate Fourier amplitudes |
| Series or array | [`NDIAAFT`](@ref) | As for `NDAAFT`, with iterative amplitude and rank adjustments |
| One channel per column | [`MVFT`](@ref) | Channel spectra and cross-spectra |
| Spike train | [`RandomJitter`](@ref) | Approximate spike times |
| Spike train | [`GammaRenewal`](@ref) | Mean and variance of the intervals between spikes, in expectation |

## One series

`surrogate(x, NDAAFT())` randomizes the Fourier phases and reorders the original values
to match the ranks of the randomized series.

```@example surr
using TimeseriesTools, TimeseriesToolsSurrogates, Random, Statistics
Random.seed!(0)
t = 0:0.001:20
x = colorednoise(t; α = 1.0) .+ sin.(2π * 8 .* t)
s = surrogate(x, NDAAFT())     # a series on the same time axis
dims(s) == dims(x)
```

The surrogate retains the peak at 8 Hz. Check the spectrum after reordering, particularly
for skewed or heavy-tailed data, since adjusting the ranks changes the Fourier amplitudes.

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

With `TimeseriesTools` loaded, Fourier surrogates of a `ToolsArray` retain the dimensions,
units, and metadata. Integer values become floating-point numbers.

## Several channels

`MVFT` adds the same random phase to all channels at each frequency, preserving the
phase differences between channels. To randomize each channel independently, apply
`surrogate` to each column.

```@example surr
a = Timeseries(randn(length(t)), t)
b = a .+ 0.5 .* randn(length(t))
X = cat(a, b; dims = Var(1:2))      # two related channels
Y = surrogate(X, MVFT())            # both channels together
Z = stack(map(c -> surrogate(c, NDAAFT()), eachslice(X; dims = Var)))
relation(X) = round(cor(X[Var = 1], X[Var = 2]); digits = 2)
relation(X), relation(Y), relation(Z)
```

The two channels retain their correlation under `MVFT`, whereas independent surrogates
give a correlation near zero. Applying `NDAAFT`, `NDIAAFT`, or `NDFT` to the entire matrix
would treat channel as another coordinate in the Fourier transform, mixing the channels.

## Testing a hypothesis

Here we test for synchrony between a spike train `st` and a second train `partner`,
made by jittering the spikes of `st`. We measure synchrony with the
[spike-time tiling coefficient](spiketrains.md#Pairwise-similarity) at a resolution of
20 ms. For each surrogate we hold `st` fixed and draw an independent train from a
gamma renewal process fitted to the intervals between spikes in `partner`.

```@example surr
using Distributions                  # needed for gammarenewal
st = gammarenewal(400, 2.0, 0.025)   # a train of 400 spikes
partner = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))
synchrony(z) = sttc(st, z; Δt = 0.02)
test = SurrogateTest(synchrony, partner, GammaRenewal(); n = 500)
pvalue(test; tail = :right)
```

`pvalue(test; tail = :right)` returns the fraction of surrogates with synchrony at
least as high as observed. The result `0.0` means that none of the 500 surrogates
reached the observed synchrony. The default `tail = :left` counts values at or below
the observed value.

## Many surrogates of the same data

We compare the maximum of `x` with the maxima of 100 surrogates with the same Fourier
amplitudes.

```@example surr
sg = surrogenerator(parent(x), RandomFourier())
peaks = [maximum(sg()) for _ in 1:100]
maximum(x), extrema(peaks)
```

The observed maximum falls within the range of the surrogate maxima. For a plain array,
each call overwrites the previous result, so use `copy(sg())` to keep individual draws.

## Spike trains

`RandomJitter` shifts each spike forward or backward by `Δt` plus the absolute value
of a zero-mean normal variate with standard deviation `σ`. `GammaRenewal` generates the
same number of spikes with independent gamma-distributed intervals. Both methods
preserve the time unit. For times in milliseconds, pass the jitter parameters in
milliseconds as plain numbers, e.g., `RandomJitter(; Δt = 2, σ = 5)`.

```@example surr
jit = surrogate(st, RandomJitter(; Δt = 0.002, σ = 0.005))
ren = surrogate(st, GammaRenewal())
sttc(st, jit; Δt = 0.02), sttc(st, ren; Δt = 0.02)
```

At 20 ms resolution the jittered train remains synchronous with `st`.
To test whether coarse timing accounts for the observed synchrony, jitter each
spike of `partner` by at least 20 ms.

```@example surr
jitter = RandomJitter(; Δt = 0.02, σ = 0.02)
test = SurrogateTest(synchrony, partner, jitter; n = 500)
pvalue(test; tail = :right)
```

Again, none of the 500 surrogates reached the observed synchrony.

## Methods for plain vectors

`TimeseriesToolsSurrogates` re-exports `AAFT` and `IAAFT` from `TimeseriesSurrogates`
for long univariate series. Methods such as `RandomShuffle` and `IAAFT`
can fail on a `ToolsArray`. Pass the underlying vector and restore the time axis with
`rebuild`.

```@example surr
y = rebuild(x; data = surrogate(parent(x), IAAFT()))
y isa RegularTimeseries, dims(y) == dims(x)
```

For values with units, use `data = surrogate(ustrip.(parent(x)), IAAFT()) * unit(x)`.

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
