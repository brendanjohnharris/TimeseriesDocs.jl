```@meta
CurrentModule = TimeseriesTools
```

# Spike trains

If you've recorded the times at which a neuron fired, you can pass them directly to [`spiketrain`](@ref).

```@example spike
using TimeseriesTools
spiketrain([0.1, 0.25, 0.4])
```

Why are all the values `true`? We've given one time for each spike.
In a binned [`SpikeTrain`](@ref) there's a value at every time step and empty bins have the value `false`.
A [`MultivariateSpikeTrain`](@ref) has one column per neuron, all on the same time axis.

## Simulated spike trains

Load `Distributions` to simulate 400 spikes with [`gammarenewal`](@ref).
We'll draw the intervals between spikes independently from a gamma distribution with shape 2 and scale 25 ms.

```@example spike
using Distributions, Random, Statistics
Random.seed!(0)
st = gammarenewal(400, 2.0, 0.025)   # 400 spikes, shape 2, scale 25 ms
```

Use [`spiketimes`](@ref) to get back the times of the spikes.

```@example spike
spiketimes(st)[1:5]
```

The mean interval should be 50 ms, so we expect about 20 spikes per second.
Let's check.

```@example spike
count(st) / duration(st)
```

To use a different distribution of intervals, you can fill a vector of spike times with [`pointprocess!`](@ref).

```@example spike
ts = zeros(400)
pointprocess!(ts, LogNormal(-3, 0.5))
spiketrain(ts)
```

## Firing rate

What was the firing rate one second into the recording?
[`TimeseriesTools.convolve`](@ref) places a Gaussian at each spike and returns a function that adds up their contributions at any time.

```@example spike
rate = TimeseriesTools.convolve(st, 0.05)    # a Gaussian of width 50 ms
rate(1.0)                                    # the rate at 1 s
```

## Spike spectra

You can calculate a power spectrum directly from the spike times.
Pass [`powerspectrum`](@ref) a range of frequencies and set `method = :schild`.
We'll start above zero to leave out the contribution of the mean rate.

```@example spike
using CairoMakie, TimeseriesMakie
fs = 0.5:0.5:60
S = powerspectrum(st, fs; method = :schild)
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, S)
fig
```

It's hard to see much of a pattern in one train.
Let's average the spectra of 100 trains and compare them with those of a Poisson process at the same rate.
We can simulate the latter by changing the shape to 1 and the scale to 50 ms.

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

Notice the dip at low frequencies for the more regularly spaced spikes.
Use the same frequency range and method for both spectra, as the power is scaled to integrate to the mean rate when you include both positive and negative frequencies.
For spike times with units, use frequencies with units as well, e.g. `(0.5:0.5:60)u"Hz"`.

!!! info
    By default, `powerspectrum` includes Gaussian smoothing with a width of 0.005 time units (5 ms for times with units).
    This reduces the power at 26 Hz by about half relative to low frequencies for times in seconds.
    For a different width you can supply an overlap function, e.g. `powerspectrum(st, 0:0.5:60; method = stoic(; σ = 0.01))`.
    In this case the range has to start at zero.

## Variability

How much does the number of spikes vary from one second to the next?
The [Fano factor](@ref fano_factor) divides the variance of the counts by their mean.
For a Poisson process we'd expect a value around 1.

```@example spike
using Unitful
fano_factor(spiketimes(st) * u"s", 1u"s")
```

If you omit the bin width, you get a curve over 100 logarithmically spaced widths.
Let's compare the two processes again.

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

Here the widths run from the mean interval to a tenth of the time between the first and last spikes.
At the right edge we're estimating the variance from only about ten bins.

## Pairwise similarity

Let's compare our original train with two others, a copy with slightly shifted spike times and an independent train.
The [spike-time tiling coefficient](@ref sttc) counts how often a spike in one train has a neighbor within `Δt` in the other.
It corrects for the fraction of time covered by these windows.

```@example spike
jittered = spiketrain(spiketimes(st) .+ 0.003 .* randn(length(st)))
independent = gammarenewal(400, 2.0, 0.025)
sttc(st, jittered; Δt = 0.01), sttc(st, independent; Δt = 0.01)
```

We can also smooth the trains with Gaussians and measure the overlap of the two firing rates with [`stoic`](@ref).

```@example spike
stoic(st, jittered; σ = 0.01), stoic(st, independent; σ = 0.01)
```

Even independent trains can overlap.
To see how much overlap you'd expect by chance, try the [surrogate test](surrogates.md#Testing-a-hypothesis).

Both functions take two spike trains or two sorted vectors of times.
With a vector of trains you get a matrix of all pairwise comparisons.
You can plot the same vector with [`spikeraster`](../../TimeseriesMakie/recipes.md#Spike-raster).

### Distances between spikes

To get the actual time differences within the 10 ms window, use [`closeneighbours`](@ref).
`nnz` counts the stored entries of the sparse matrix, including pairs of spikes at distance zero.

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
