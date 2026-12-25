```@meta
CurrentModule = TimeseriesTools
```

# Spike trains

A [`SpikeTrain`](@ref) is a series of `Bool` values, where `true` marks a spike, and
[`spiketimes`](@ref) returns the times of the spikes. A `MultivariateSpikeTrain` is a `Bool` matrix
over time and neuron.

[`spiketrain`](@ref) builds a train from a vector of times: the lookup holds the spike times, and every
value is `true`. A binned train, or a column of a `MultivariateSpikeTrain`, has a `Bool` for every time
step instead. The functions below accept both forms, except `TimeseriesTools.convolve`, which needs the
first. `spiketrain(spiketimes(x))` converts a binned train.

With `Distributions` loaded, [`gammarenewal`](@ref) simulates a renewal process whose inter-spike
intervals are gamma distributed:

```@example spike
using TimeseriesTools, Distributions, Random, Statistics
Random.seed!(0)
st = gammarenewal(400, 2.0, 0.025)   # 400 spikes; shape 2, scale 25 ms, so a mean interval of 50 ms
```

```@example spike
spiketimes(st)[1:5], count(st) / duration(st)   # the first spike times, and the mean rate
```

[`pointprocess!`](@ref) fills a vector with the spike times of a renewal process, for any distribution
of intervals:

```@example spike
ts = zeros(400)
pointprocess!(ts, LogNormal(-3, 0.5))
spiketrain(ts)
```

## Spike spectra

[`powerspectrum`](@ref) and [`energyspectrum`](@ref) accept a spike train, given a range of
frequencies. If the number of frequencies is odd, the last one is dropped. There are two methods:

- `method = :schild` evaluates the Fourier transform of the spike times directly, at the frequencies
  you give (Schild, 1982). Start the range above zero, since the value at zero only reflects the number
  of spikes.
- The default takes the Fourier transform of the autocorrelation of the train, estimated with the
  [`stoic`](@ref) kernel. Start the range at zero, because only its step and length are used, and drop
  the first value afterwards: `powerspectrum(st, 0:0.5:60)[2:end]`. The kernel is a Gaussian of width
  `σ = 0.005` (5 ms), which halves the power near 26 Hz and leaves less than a tenth of it at 60 Hz.

Both rescale the result, so that its integral over the given range, counting negative frequencies too, is
the mean rate. Compare levels only between spectra over the same range.

One train gives a noisy estimate:

```@example spike
using CairoMakie, TimeseriesMakie
fs = 0.5:0.5:60
S = powerspectrum(st, fs; method = :schild)
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, S)
fig
```

Averaging over independent trains shows the shape. A gamma renewal process with shape 2 is
more regular than a Poisson process (shape 1) with the same mean interval, so its power at low
frequency is only half of its power at high frequency:

```@example spike
spec(st) = powerspectrum(st, fs; method = :schild)
average(shape, scale) = mean(spec(gammarenewal(4000, shape, scale)) for _ in 1:100)
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, average(2.0, 0.025); label = "gamma, shape 2")
lines!(ax, average(1.0, 0.05); label = "Poisson")
axislegend(ax; position = :rb)
fig
```

[`spikefft`](@ref)`(fs, st)` returns the complex Fourier transform of the spike times, for example for
their phase.

## Variability

[`fano_factor`](@ref) is the variance-to-mean ratio of the spike counts in bins of a given
width; `1` is Poisson-like, and a renewal process with a regular interval falls below it.
Given no bin widths it evaluates a hundred of them, logarithmically spaced from the mean interval to a
tenth of the recording, and returns a series indexed by bin width:

```@example spike
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, xlabel = "Bin width (s)", ylabel = "Fano factor")
lines!(ax, fano_factor(gammarenewal(4000, 2.0, 0.025)); label = "gamma, shape 2")
lines!(ax, fano_factor(gammarenewal(4000, 1.0, 0.05)); label = "Poisson")
axislegend(ax; position = :lt)
fig
```

The widest bins leave only ten counts for the variance, so the right end of each curve is noisy.

[`TimeseriesTools.convolve`](@ref) smooths a spike train with a kernel, returning a function of time that
evaluates the resulting rate estimate. It is not exported, so write the package name.

## Pairwise similarity

Two measures of how closely two spike trains follow each other. [`sttc`](@ref) is the
spike-time tiling coefficient (Cutts & Eglen, 2014): the fraction of spikes in each train
that fall within `Δt` of a spike in the other, corrected for the fraction of time the
windows tile. [`stoic`](@ref) is the overlap-integral coefficient (Schreiber et al., 2003):
the normalised inner product of the two trains after convolution with a Gaussian of width
`σ`. Both accept spike trains or plain vectors of sorted times, and given a vector of trains
return the pairwise matrix.

```@example spike
jittered = spiketrain(spiketimes(st) .+ 0.003 .* randn(length(st)))   # the same train, shifted by ~3 ms
independent = gammarenewal(400, 2.0, 0.025)
(sttc(st, jittered; Δt = 0.01), sttc(st, independent; Δt = 0.01)),
(stoic(st, jittered; σ = 0.01), stoic(st, independent; σ = 0.01))
```

`sttc` is corrected for chance, so independent trains score near zero. `stoic` is an inner
product of smoothed, non-negative rates, so two independent trains at the same rate score
well above zero; judge it against surrogates (see [Surrogates](surrogates.md)) rather than
against zero.

[`closeneighbours`](@ref) takes the spike times of two trains (not the trains themselves) and returns
the distances that underlie these measures, as a sparse matrix with one entry for every pair of spikes
within `Δt` of each other:

```@example spike
D = closeneighbours(spiketimes(st), spiketimes(jittered); Δt = 0.01)
size(D), count(!iszero, D)
```

## Surrogates

Spike-train surrogate methods (`RandomJitter`, `GammaRenewal`) live in the separate
[TimeseriesToolsSurrogates.jl](https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl)
package; see [Surrogates](surrogates.md).

## Reference

```@docs
spiketrain
spiketimes
gammarenewal
gammarenewal!
pointprocess!
sttc
stoic
closeneighbours
spikefft
TimeseriesTools.convolve
fano_factor
```

The types [`SpikeTrain`](@ref), [`UnivariateSpikeTrain`](@ref) and
[`MultivariateSpikeTrain`](@ref) are documented with the other
[time-series types](../base/timeseries.md#Reference).
