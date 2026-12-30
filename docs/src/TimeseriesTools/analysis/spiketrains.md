```@meta
CurrentModule = TimeseriesTools
```

# Spike trains

[`spiketrain`](@ref) constructs a [`SpikeTrain`](@ref) from a vector of spike times.

```@example spike
using TimeseriesTools
spiketrain([0.1, 0.25, 0.4])
```

Every value is `true` (displayed as `1`), since each time point marks a spike.
A binned train has a value for every time step, with `false` in the empty bins.

```@example spike
binned = Timeseries([false, true, false, true, true], 0:0.1:0.4)
spiketimes(binned)
```

[`spiketimes`](@ref) returns the times of the three occupied bins.
For several neurons on the same time axis, a [`MultivariateSpikeTrain`](@ref) has one column per neuron.
If the time axes differ, pass a vector of trains to [`spikeraster`](../../TimeseriesMakie/recipes.md#Spike-raster).

## Simulated spike trains

Load `Distributions` to simulate spikes with [`gammarenewal`](@ref).
The intervals between successive spikes are independent draws from a gamma distribution.
Here we measure time in seconds and use a shape of 2 and a scale of 0.025 s.

```@example spike
using Distributions, Random, Statistics
Random.seed!(0)
st = gammarenewal(400, 2.0, 0.025)   # 400 spikes, shape 2, scale 25 ms
```

The 400 spikes span about 20 s. The first few times illustrate the uneven spacing.

```@example spike
spiketimes(st)[1:5]
```

The mean interval of the distribution is the shape times the scale, or 50 ms.
The corresponding mean firing rate is 20 spikes per second.

```@example spike
count(st) / duration(st)
```

For another distribution of intervals, such as a lognormal distribution, use [`pointprocess!`](@ref) to fill a vector with spike times.

```@example spike
ts = zeros(400)
pointprocess!(ts, LogNormal(-3, 0.5))
spiketrain(ts)
```

## Firing rate

To estimate the rate at a given time, use [`TimeseriesTools.convolve`](@ref).
By default the returned function sums Gaussians centered on the spike times.

```@example spike
rate = TimeseriesTools.convolve(st, 0.05)    # a Gaussian of width 50 ms
rate(1.0)                                    # the rate at 1 s
```

The width of the Gaussian sets the time scale over which nearby spikes contribute to the estimate, here 50 ms.

## Spike spectra

[`powerspectrum`](@ref) and [`energyspectrum`](@ref) take a spike train and a range of frequencies.
Use `method = :schild` to compute the spectrum directly from the spike times (Schild, 1982).
We start at 0.5 Hz to exclude the peak at zero due to the mean firing rate.

```@example spike
using CairoMakie, TimeseriesMakie
fs = 0.5:0.5:60
S = powerspectrum(st, fs; method = :schild)
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power")
lines!(ax, S)
fig
```

The power varies considerably between adjacent frequencies for this single train.
To compare two processes with the same mean firing rate, we average the spectra of 100 trains from each process.
A gamma distribution with shape 1 and scale 50 ms gives the exponential intervals of a Poisson process.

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

The gamma process with shape 2 has more regular intervals and less low-frequency power than the Poisson process.
Above about 20 Hz the two spectra largely overlap.

Use the same frequency range and method for both processes.
The power spectral density integrates to the firing rate over the specified range when the corresponding negative frequencies are included.
For spike times with units, give the frequencies units as well, e.g., `(0.5:0.5:60)u"Hz"` with `Unitful` loaded.
Use `spikefft(fs, st)` for the complex Fourier transform.

!!! info "Smoothing"
    By default, `powerspectrum` smooths the spikes with a Gaussian of standard deviation 0.005 time units (5 ms for times with units).
    For times in seconds, smoothing attenuates power at 26 Hz by about half relative to low frequencies.
    To change the width, pass an overlap function, e.g., `powerspectrum(st, 0:0.5:60; method = stoic(; σ = 0.01))`.
    The frequency range must then start at zero. Omit the first value of the result to exclude the mean rate.

## Variability

The [Fano factor](@ref fano_factor) is the variance of the spike counts in equal time bins divided by the mean count.
For the original train, we use bins one second wide. If the spike times have units, give the bin width a time unit too.

```@example spike
using Unitful
fano_factor(spiketimes(st) * u"s", 1u"s")
```

The ratio is about 0.43, below the value of 1 for a Poisson process.
Omit the bin width to obtain a series indexed by 100 logarithmically spaced widths.
For each of the two new trains below, the smallest width is the mean interval between spikes.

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

For bins near 1 s wide, the gamma process gives a Fano factor close to 0.5.
The estimates fluctuate more at the right of the plot, where the widest bins each span a tenth of the recording.
Only ten counts then contribute to the variance.

## Pairwise similarity

The [spike-time tiling coefficient](@ref sttc) measures how often a spike in one train falls within `Δt` of a spike in the other.
The coefficient corrects for the fraction of time covered by these intervals (Cutts & Eglen, 2014).
Here we compare `st` with a copy whose spike times have been shifted by random amounts (standard deviation 3 ms), then with an independent train.

```@example spike
jittered = spiketrain(spiketimes(st) .+ 0.003 .* randn(length(st)))
independent = gammarenewal(400, 2.0, 0.025)
sttc(st, jittered; Δt = 0.01), sttc(st, independent; Δt = 0.01)
```

At a tolerance of 10 ms the coefficient is 1 for the shifted copy and close to zero for the independent train.

The overlap-integral coefficient [`stoic`](@ref) compares the firing rates after smoothing each train with a Gaussian.
The coefficient is the normalized inner product of the two rates (Schreiber et al., 2003).

```@example spike
stoic(st, jittered; σ = 0.01), stoic(st, independent; σ = 0.01)
```

Even the independent pair has an overlap of about 0.52, since the two rates can be positive at the same time.
To estimate the overlap due to chance, use a [surrogate test](surrogates.md#Testing-a-hypothesis) with `RandomJitter` or `GammaRenewal` from `TimeseriesToolsSurrogates`.

Both `sttc` and `stoic` accept two trains or two sorted vectors of spike times.
A vector of trains gives a matrix of pairwise similarities.

### Distances between spikes

[`closeneighbours`](@ref) stores the absolute time differences for pairs of spikes at most `Δt` apart in a sparse matrix.

```@example spike
using SparseArrays
D = closeneighbours(st, jittered; Δt = 0.01)
size(D), nnz(D)
```

There are more pairs than spikes in `st`, since a spike can have several neighbors within 10 ms.
`nnz` counts even pairs with a time difference of zero.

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
