```@meta
CurrentModule = TimeseriesTools
```

# Spike trains

`spiketrain([0.1, 0.25, 0.4])` gives a [`SpikeTrain`](@ref) with three time points,
one per spike. Each value is `true`. In a binned train, `false` marks an empty bin,
so [`spiketimes`](@ref) returns only the times of occupied bins.

A [`MultivariateSpikeTrain`](@ref) has one column per neuron. To plot trains with
different time axes, pass a vector of trains to
[`spikeraster`](../../TimeseriesMakie/recipes.md#Spike-raster).

## Simulated spike trains

With `Distributions` loaded, [`gammarenewal`](@ref) draws independent intervals between
spikes from a gamma distribution. A shape of 2 and scale of 25 ms give a mean interval
of 50 ms, corresponding to a firing rate of 20 spikes per second.

```@example spike
using TimeseriesTools, Distributions, Random, Statistics
Random.seed!(0)
st = gammarenewal(400, 2.0, 0.025)   # 400 spikes, shape 2, scale 25 ms
```

```@example spike
spiketimes(st)[1:5]
```

```@example spike
count(st) / duration(st)
```

For another interval distribution, use [`pointprocess!`](@ref) to fill a vector with
the spike times.

```@example spike
ts = zeros(400)
pointprocess!(ts, LogNormal(-3, 0.5))
spiketrain(ts)
```

## Firing rate

[`TimeseriesTools.convolve`](@ref) estimates the firing rate as a function of time
by placing a kernel at each spike and summing over spikes.

```@example spike
rate = TimeseriesTools.convolve(st, 0.05)    # a Gaussian of width 50 ms
rate(1.0)                                    # the rate at 1 s
```

## Spike spectra

[`powerspectrum`](@ref) and [`energyspectrum`](@ref) take a spike train and a range of
frequencies. By default Gaussian smoothing reduces power near 26 Hz by half relative
to low frequencies. The width is 5 ms for spike times with units, or 0.005 for times
in seconds without units.
To compute the periodogram directly from the spike times, use `method = :schild`
(Schild, 1982). Use `spikefft(fs, st)` for the complex Fourier transform.

```@example spike
using CairoMakie, TimeseriesMakie
fs = 0.5:0.5:60
S = powerspectrum(st, fs; method = :schild)
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, S)
fig
```

Start above zero to exclude the peak due to the mean firing rate. For spike times with
units, supply frequencies with units too, as in `(0.5:0.5:60)u"Hz"`.
The power spectrum integrates to the firing rate over the specified range, counting
the corresponding negative frequencies. Use the same range and method when comparing
spectra.

Averaging over 100 independent trains reveals the difference between the gamma renewal
process (shape 2) and a Poisson process (shape 1) with the same mean rate.

```@example spike
spec(st) = powerspectrum(st, fs; method = :schild)
average(shape, scale) = mean(
    spec(gammarenewal(4000, shape, scale)) for _ in 1:100
)
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power",
          limits = (nothing, (0, nothing)))
lines!(ax, average(2.0, 0.025); label = "gamma, shape 2")
lines!(ax, average(1.0, 0.05); label = "Poisson")
axislegend(ax; position = :rb)
fig
```

For the more regular gamma process, the low-frequency power is about half the
high-frequency power.

For a different smoothing width, pass an overlap function such as `stoic(; σ = 0.01)`.
An overlap function requires a range starting at zero, so drop the first value
afterward with `powerspectrum(st, 0:0.5:60; method = stoic(; σ = 0.01))[2:end]`.

## Variability

The Fano factor is the variance of the spike counts divided by their mean. For a Poisson
process the ratio is 1, whereas the more regular gamma process gives a lower ratio
in wide bins.

```@example spike
F_gamma = fano_factor(gammarenewal(4000, 2.0, 0.025))
F_poisson = fano_factor(gammarenewal(4000, 1.0, 0.05))
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10,
          xlabel = "Bin width (s)", ylabel = "Fano factor")
lines!(ax, F_gamma; label = "gamma, shape 2")
lines!(ax, F_poisson; label = "Poisson")
axislegend(ax; position = :lt)
fig
```

[`fano_factor`](@ref) returns a series indexed by bin width. The 100 default widths are
logarithmically spaced, here from the mean interval to a tenth of the recording duration.
The largest bins leave only ten counts for estimating the variance, hence the fluctuations
at the right of the plot. For spike times with units, supply bin widths with units too.

## Pairwise similarity

The spike-time tiling coefficient [`sttc`](@ref) measures the fraction of spikes in each
train within `Δt` of a spike in the other, correcting for the fraction of time covered
by these windows (Cutts & Eglen, 2014). Here we compare `st` with a copy jittered by
3 ms (standard deviation) and with an independent train.

```@example spike
jittered = spiketrain(spiketimes(st) .+ 0.003 .* randn(length(st)))
independent = gammarenewal(400, 2.0, 0.025)
sttc(st, jittered; Δt = 0.01), sttc(st, independent; Δt = 0.01)
```

The overlap-integral coefficient [`stoic`](@ref) is the normalized inner product of
the two trains after smoothing with a Gaussian of width `σ` (Schreiber et al., 2003).

```@example spike
stoic(st, jittered; σ = 0.01), stoic(st, independent; σ = 0.01)
```

For independent trains, `sttc` is near zero. The smoothed rates are nonnegative, so
`stoic` can be appreciable even under independence. Compare the observed overlap with
[`RandomJitter` or `GammaRenewal` surrogates](surrogates.md#Spike-trains) from
`TimeseriesToolsSurrogates`.

Both coefficients accept two trains or two sorted vectors of spike times.
A vector of trains gives the matrix of pairwise similarities.

### Distances between spikes

[`closeneighbours`](@ref) stores the distances between spikes up to `Δt` apart in a
sparse matrix. `nnz` counts all stored pairs, including coincidences at distance zero.

```@example spike
using SparseArrays
D = closeneighbours(st, jittered; Δt = 0.01)
size(D), nnz(D)      # nnz counts the pairs
```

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

The types [`SpikeTrain`](@ref), [`UnivariateSpikeTrain`](@ref), and
[`MultivariateSpikeTrain`](@ref) are documented with the other
[time-series types](../base/timeseries.md#Reference).
