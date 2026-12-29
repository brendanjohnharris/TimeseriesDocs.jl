```@meta
CurrentModule = TimeseriesTools
```

# Peaks and spectral fitting

## Finding peaks

[`findpeaks`](@ref) locates maxima in a time series or spectrum. A peak's *prominence*
is its height above the higher of the two valleys separating the peak from higher ground.
Here we find the most prominent peak in the power spectrum of a noisy 10 Hz oscillation.

```@example mapple
using TimeseriesTools, Random
Random.seed!(2)
t = 0:0.001:300                                 # 300 s at 1 kHz
ϕ = 2π .* (10 .* t .+ (0.5 / (2π * 0.05)) .* (1 .- cos.(2π * 0.05 .* t)))
rhythm = sin.(ϕ)                                # 10 Hz, varies by ±0.5 Hz
x = colorednoise(t; α = 1.5) .+ 0.5 .* rhythm   # on a 1/f^1.5 background
S = powerspectrum(x, 0.05)
pks, proms, widths = findpeaks(S, 20; N = 1)    # only the most prominent
lookup(pks, 𝑓), widths
```

The peak lies at 9.6 Hz, within the ±0.5 Hz variation of the simulated frequency.
The second argument requires a maximum over 20 samples on either side, corresponding
to 1 Hz here.

The three outputs give peak values, prominences, and intervals at half prominence,
indexed by peak position. [`maskpeaks`](@ref) labels the samples in each interval with
the peak index. Both functions search along `dims` (default 1) in a multivariate series
or spectrum. To skip `NaN` and `missing` values that would exclude adjacent peaks, pass
`strict = false`.

## Fitting a spectrum with MAPPLE

[`MAPPLE`](@ref) (Adaptive Peaks and Power-Law Exponents) fits a broken power law
and Gaussian peaks to a power spectrum. On logarithmic axes the background consists
of straight segments with smooth transitions between slopes. The simulated background
``1/f^{1.5}`` has a single slope, ``β = -1.5``.

### Preparing the spectrum

The fit minimizes the sum of squared differences in log-10 power. To give each decade
of frequency similar weight, select positive frequencies and
[average in logarithmic bins](spectra.md#Log-frequency-sampling).

```@example mapple
Slog = logsample(S[𝑓 = 1 .. 200])
length(S), length(Slog)
```

For a spectrum with units, use `logsample(ustripall(S)[𝑓 = 1 .. 50])`. Interpret
frequencies in the units of the original spectrum, even when the model prints Hz.

### Running the fit

Load [`Optim`](https://github.com/JuliaNLSolvers/Optim.jl) and `ForwardDiff` to refine
the parameters. For each candidate number of segments (one to three by default), `fit`
detects peaks after subtracting the background and refines the model. `fit` selects
the model with the lowest Bayesian information criterion (BIC). Without these packages,
`fit` returns only a rough estimate, usually with one segment.

```@example mapple
using Optim, ForwardDiff
m = fit(MAPPLE, Slog)
```

The fitted exponent is close to −1.5. Of the two peaks, only the one near 10 Hz
corresponds to the simulated oscillation. The two peaks have similar heights, but
the peak near 2 Hz adds only 7% to the background power, compared with 64% at 10 Hz.

### Quality of the fit

[`predict`](@ref) evaluates the model at the frequencies of the measured spectrum.
[`rsquared`](@ref) and [`mapple_residuals`](@ref) give the coefficient of determination
and residuals in log-10 power.

```@example mapple
using CairoMakie, TimeseriesMakie
f = collect(lookup(Slog, 𝑓))
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Power",
          title = "R² = $(round(rsquared(m, Slog); digits = 3))")
scatter!(ax, f, collect(parent(Slog)); label = "spectrum")
lines!(ax, f, predict(m, f); color = :crimson, linewidth = 2,
       label = "MAPPLE")
axislegend(ax)
fig
```

### Fitted values

| Value | In the units of the spectrum | As a parameter |
|:---|:---|:---|
| Exponent of each segment | [`betas`](@ref) | `betas` |
| Frequency where each segment ends | [`breakfrequencies`](@ref) | [`breakpoints`](@ref) |
| Center of each peak | [`peakcentres`](@ref) | [`peakfreqs`](@ref) |
| Width of each peak | [`peakbandwidths`](@ref) | [`peaksigmas`](@ref) |
| Height of each peak | [`peakheights`](@ref) | [`peakamplitudes`](@ref) |

```@example mapple
betas(m), breakfrequencies(m)
```

```@example mapple
peakcentres(m)
```

The last entry of `breakfrequencies` marks the upper end of the fit (204 Hz), so a model with
one segment has no break. Peak heights and frequencies are stored as base-10 logarithms.
`peakbandwidths` gives the full width at half maximum, whereas `peaksigmas` gives
`atanh(σ / f)` for a peak centered at `f` with standard deviation `σ`.

### Controlling the fit

To retain only the strongest peak in the example, set `peaks = 1`. For automatic
detection, `peak_threshold` sets the minimum prominence in robust standard deviations
of the residual (default 5).

| Keyword | Applies to | Meaning |
|:---|:---|:---|
| `max_components` | `fit` | Largest number of segments to try |
| `components` | `fit` | Fixed number of segments |
| `window` | `fit` | Samples to compare on each side of a peak |
| `w` | Refinement | Weights of squared residuals |
| `fix` | Refinement | Parameters to hold fixed |
| `multistart` | Refinement | Extra fits from random starting values |
| `iterations` | Refinement | Maximum iterations of the optimizer |

With automatic segment selection, pass refinement options to `fit` as
`refine = (; multistart = 4)`. With an integer `components`, `fit` returns a rough
model and rejects `w` with an `ArgumentError`. Pass the weights to [`fit!`](@ref)
when refining the model. Here we hold the slope at the simulated value.

```@example mapple
m2 = fit(MAPPLE, Slog; components = 1, peaks = 1)   # a rough fit
fit!(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
betas(m2), peakcentres(m2)
```

`w = true` weights each sample by the local spacing of frequencies on the logarithmic
axis, as computed by [`logweights`](@ref). The initial peak detection ignores
the weights, so noise in an unbinned spectrum can still give spurious peaks.

### Fixed parameters

Use `freelabels(m, Slog)` to find the names of the fitted parameters. Pair each name
with its fixed value in the [parameter units](#Fitted-values).

```julia
fix = ["components[1].β" => -2.0]
fit(MAPPLE, Slog; refine = (; fix))
```

For a model with at least two segments, `"components[1].log_f_stop" => log10(30)`
fixes the first break at 30 Hz. To fix the standard deviation of a peak centered
at 10 Hz to 1 Hz, use `"peaks[1].log_σ" => atanh(1 / 10)`.

`fit` omits fixed parameters from the optimization and the BIC penalty. A label applies
only to models containing that parameter. If no candidate contains the parameter,
`fit` throws an error.

### Uncertainty

[`stderror`](@ref) and [`vcov`](@ref) estimate asymptotic standard errors and the
covariance matrix of the fitted parameters from the Hessian of the residual sum of
squares. Both require `Optim` and `ForwardDiff`.

!!! warning "Errors for an averaged spectrum"
    The estimates assume independent residuals of equal variance. Correlation between
    adjacent bins can lead to underestimated errors. To estimate variation across
    recordings, resample independent recordings and repeat the fit.

```@example mapple
se = stderror(m, Slog)
se.log_A, se.components[1].β
```

Pass the same `w` and `fix` used for fitting. [`freelabels`](@ref) with the same `fix`
gives the parameter order in the covariance matrix. The fixed exponent in `m2` has
zero standard error.

```@example mapple
se2 = stderror(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
se2.log_A, se2.components[1].β
```

### Plain vectors

[`fit_mapple`](@ref) takes vectors of log-10 frequencies and log-10 power. Pass the
initial parameters as the third argument to refine the fit with the options of `fit!`.

```julia
f = collect(lookup(Slog, 𝑓))
log_f, log_s = log10.(f), log10.(parent(Slog))
init = fit_mapple(log_f, log_s; components = 1)
fit_mapple(log_f, log_s, init; fix = ["components[1].β" => -2.0])
```

## Reference

```@docs
findpeaks
maskpeaks
maskpeaks!
```

### Model

```@docs
MAPPLE
mapple
fit(::Type{MAPPLE}, ::DimensionalData.AbstractDimVector)
fit!(::MAPPLE, ::DimensionalData.AbstractDimVector)
fit_mapple
predict(::MAPPLE, ::Any)
logweights
```

### Parameters

```@docs
betas
breakpoints
breakfrequencies
peakfreqs
peaksigmas
peakamplitudes
peakcentres
peakbandwidths
peakheights
peakparams
peakparams_hz
```

### Goodness of fit and uncertainty

```@docs
rsquared
mapple_residuals
mapple_loss
vcov(::MAPPLE, ::DimensionalData.AbstractDimVector)
stderror(::MAPPLE, ::DimensionalData.AbstractDimVector)
freelabels
```
