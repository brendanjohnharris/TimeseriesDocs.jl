```@meta
CurrentModule = TimeseriesTools
```

# Spike trains

A spike train holds the times at which a neuron fires. The functions on this page make and simulate spike
trains, and measure their firing rate, spectrum, variability, and similarity.

| Task | Function | Package |
|:---|:---|:---|
| Make a spike train from spike times | [`spiketrain`](@ref) | none |
| Get the spike times of a train | [`spiketimes`](@ref) | none |
| Simulate a spike train | [`gammarenewal`](@ref), [`pointprocess!`](@ref) | `Distributions` |
| Estimate the firing rate over time | [`TimeseriesTools.convolve`](@ref) | none |
| Compute the spectrum | [`powerspectrum`](@ref) | none |
| Measure the variability of spike counts | [`fano_factor`](@ref) | none |
| Compare two trains | [`sttc`](@ref), [`stoic`](@ref) | none |

## Making a spike train

`spiketrain` makes a spike train from a vector of spike times, for example `spiketrain([0.1, 0.25, 0.4])`.
The result is a [`SpikeTrain`](@ref): a series of `Bool` values, where `true` marks a spike. The time axis
holds only the spike times, so every value is `true`.

- `spiketimes` returns the times of the spikes.
- A [`MultivariateSpikeTrain`](@ref) is a `Bool` matrix over time and neuron.
- A binned train has a `Bool` for every time step, not only for the spikes, and so does each column of a
  `MultivariateSpikeTrain`. The functions below also accept this form, and count only the `true` values as
  spikes.
- To plot spike trains, pass a vector of trains to `spikeraster` (see
  [Recipes](../../TimeseriesMakie/recipes.md#Spike-raster)).

## Simulated spike trains

With `Distributions` loaded, `gammarenewal` simulates a renewal process: the intervals between spikes are
independent draws from one distribution, here a gamma distribution. In this example, a shape of 2 and a
scale of 25 ms give a mean interval of 50 ms:

```@example spike
using TimeseriesTools, Distributions, Random, Statistics
Random.seed!(0)
st = gammarenewal(400, 2.0, 0.025)   # 400 spikes, shape 2, scale 25 ms
```

The first spike times are:

```@example spike
spiketimes(st)[1:5]
```

The mean rate, in spikes per second, is close to one over the mean interval:

```@example spike
count(st) / duration(st)
```

For any other distribution of intervals, `pointprocess!` fills a vector with the spike times of a renewal
process:

```@example spike
ts = zeros(400)
pointprocess!(ts, LogNormal(-3, 0.5))
spiketrain(ts)
```

## Firing rate

`TimeseriesTools.convolve` smooths a spike train with a kernel, and returns a function of time that gives the
estimated rate. The function is not exported, so write the package name:

```@example spike
rate = TimeseriesTools.convolve(st, 0.05)    # a Gaussian of width 50 ms
rate(1.0)                                    # the rate at 1 s
```

## Spike spectra

`powerspectrum` and [`energyspectrum`](@ref) accept a spike train and a range of frequencies, and offer two
methods. The first, `method = :schild`, evaluates the Fourier transform of the spike times directly at
these frequencies (Schild, 1982):

```@example spike
using CairoMakie, TimeseriesMakie
fs = 0.5:0.5:60
S = powerspectrum(st, fs; method = :schild)
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, S)
fig
```

One train gives a noisy estimate, as here. The average over independent trains shows the shape. This example
compares a gamma renewal process of shape 2 with a Poisson process (shape 1) of the same mean interval:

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

The gamma process is more regular than the Poisson process, so its power at low frequency is only half of its
power at high frequency.

- Start the range above zero, since the large value at zero comes from the mean rate, not from the timing
  of the spikes.
- Both methods rescale the power spectrum: its integral over the given range, counting negative
  frequencies too, is about the mean rate. Compare levels only between spectra with the same range and
  method.
- If the spike times have units, give the frequencies a unit too, as in `(0.5:0.5:60)u"Hz"`.
- `spikefft(fs, st)` returns the complex Fourier transform of the spike times, for example for its phase.

### Default method

Without `method`, the result is the spectrum of the train after smoothing with a Gaussian of width
`σ = 0.005` (5 ms). Relative to low frequencies, this smoothing halves the power near 26 Hz, and leaves
about 3% at 60 Hz.

For another width, pass a function that measures the overlap of two trains, such as
`method = stoic(; σ = 0.01)`. Such a method needs a range that starts at zero, so drop the first value
afterwards: `powerspectrum(st, 0:0.5:60; method = stoic(; σ = 0.01))[2:end]`.

## Variability

`fano_factor` returns the variance of the spike counts divided by their mean, for bins of a given width. A
value of 1 is Poisson-like, and a renewal process with regular intervals gives a lower value. This example
compares the gamma and Poisson processes of the previous section:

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

- If you give no bin widths, as here, `fano_factor` uses a hundred of them, logarithmically spaced from
  the mean interval to a tenth of the time from the first to the last spike. The result is a series over
  bin width.
- `fano_factor` needs spike times without units, which `ustripall(st)` returns.
- The widest bins leave only ten counts for the variance, so the right end of each curve is noisy.

## Pairwise similarity

Two functions measure how closely two spike trains follow each other:

- `sttc` is the spike-time tiling coefficient (Cutts & Eglen, 2014): the fraction of spikes in each train
  that fall within `Δt` of a spike in the other, corrected for the fraction of time that these windows
  cover.
- `stoic` is the overlap-integral coefficient (Schreiber et al., 2003): the normalized inner product of
  the two trains, after convolution with a Gaussian of width `σ`.

This example compares `st` with a copy whose spikes are each moved at random, by about 3 ms (first number), and
with an independent train (second number):

```@example spike
jittered = spiketrain(spiketimes(st) .+ 0.003 .* randn(length(st)))
independent = gammarenewal(400, 2.0, 0.025)
sttc(st, jittered; Δt = 0.01), sttc(st, independent; Δt = 0.01)
```

```@example spike
stoic(st, jittered; σ = 0.01), stoic(st, independent; σ = 0.01)
```

- `sttc` is corrected for chance, so independent trains score near zero.
- `stoic` is an inner product of smoothed rates, which are never negative. Two independent trains at the
  same rate therefore score well above zero. Compare the score with surrogates (randomized copies of the
  train, see [Surrogates](surrogates.md)) rather than with zero.
- Both functions accept spike trains, or plain vectors of sorted spike times.
- For a vector of trains, both functions return the matrix of all pairs.

### Distances between spikes

[`closeneighbours`](@ref) returns the distances that underlie these measures, as a sparse matrix with one
entry for every pair of spikes within `Δt` of each other. The arguments are two spike trains, or two sorted
vectors of spike times:

```@example spike
using SparseArrays
D = closeneighbours(st, jittered; Δt = 0.01)
size(D), nnz(D)      # nnz counts the pairs
```

`nnz` also counts the pairs at distance zero, which `count(!iszero, D)` leaves out.

## Surrogates

The surrogate methods `RandomJitter` and `GammaRenewal` for spike trains are in a separate package,
[TimeseriesToolsSurrogates.jl](https://github.com/brendanjohnharris/TimeseriesToolsSurrogates.jl). See
[Surrogates](surrogates.md).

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
