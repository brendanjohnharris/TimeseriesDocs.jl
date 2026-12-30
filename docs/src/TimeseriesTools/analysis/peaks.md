```@meta
CurrentModule = TimeseriesTools
```

# Peaks and spectral fitting

## Finding peaks

The frequency of the oscillation in this example varies between 9.5 and 10.5 Hz.
We add [colored noise](spectra.md#Log-frequency-sampling) and compute the power spectrum at intervals of 0.05 Hz.

```@example mapple
using TimeseriesTools, Random
Random.seed!(2)
t = 0:0.001:300                                 # 300 s at 1 kHz
ϕ = 2π .* (10 .* t .+ (0.5 / (2π * 0.05)) .* (1 .- cos.(2π * 0.05 .* t)))
rhythm = sin.(ϕ)                                # 10 Hz, varies by ±0.5 Hz
x = colorednoise(t; α = 1.5) .+ 0.5 .* rhythm   # on a 1/f^1.5 background
S = powerspectrum(x, 0.05)
nothing # hide
```

[`findpeaks`](@ref) locates local maxima in a spectrum or time series.
For each maximum, the *prominence* measures how far the peak rises above the surrounding values.
On each side, find the minimum between the peak and the next point at least as high, or the edge of the spectrum.
The prominence is the height above the higher of these two minima.

Here a peak must be a maximum over 20 samples (1 Hz) on either side.
`N = 1` keeps the most prominent peak.

```@example mapple
pks, proms, widths = findpeaks(S, 20; N = 1)
lookup(pks, 𝑓), widths
```

The peak is at 9.6 Hz. The three results give the value, prominence, and interval at half prominence, each indexed by peak frequency.
Use [`maskpeaks`](@ref) with the same arguments to label samples in each interval with the peak index.

For multivariate data, `dims` selects the axis to search (the first by default).
Both functions exclude peaks next to gaps. Pass `strict = false` to skip `NaN` and `missing` values.

## Fitting a spectrum with MAPPLE

The most prominent maximum need not lie at the center of a broad peak.
To estimate the center and width, [`MAPPLE`](@ref) fits Gaussian peaks on a power-law background.
On logarithmic axes the background consists of straight segments with smooth transitions between slopes.
The simulated noise has a spectrum proportional to ``1/f^{1.5}``, so we expect one segment with slope −1.5.

### Preparing the spectrum

The fit minimizes the sum of squared differences in log-10 power.
At a spacing of 0.05 Hz, the range from 10 to 100 Hz contains ten times as many intervals as the range from 1 to 10 Hz.
To give both ranges similar weight, select positive frequencies and [average in logarithmic bins](spectra.md#Log-frequency-sampling).

```@example mapple
Slog = logsample(S[𝑓 = 1 .. 200])
length(S), length(Slog)
```

If the spectrum has units, strip them with `ustripall(S)` before selecting frequencies.
Interpret the fitted frequencies in the original frequency units even when the model displays Hz.

### Running the fit

Load [Optim](https://github.com/JuliaNLSolvers/Optim.jl) and `ForwardDiff` to refine the parameter estimates.
By default, `fit` tries backgrounds with one, two, and three segments.
For each background, `fit` detects peaks in the residuals and refines the background and peaks together.

```@example mapple
using Optim, ForwardDiff
m = fit(MAPPLE, Slog)
```

The model with the lowest Bayesian information criterion (BIC) has one segment and two peaks.
Without `Optim` and `ForwardDiff` the result is a rough estimate with the same initial slope for all segments.

### Quality of the fit

[`predict`](@ref) evaluates the fitted model at the frequencies of the binned spectrum.
[`rsquared`](@ref) and [`mapple_residuals`](@ref) give the coefficient of determination and residuals in log-10 power.

```@example mapple
using CairoMakie, TimeseriesMakie
f = collect(lookup(Slog, 𝑓))
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Power",
          title = "R² = $(round(rsquared(m, Slog); digits = 5))")
scatter!(ax, f, collect(parent(Slog)); label = "spectrum")
lines!(ax, f, predict(m, f); color = :crimson, linewidth = 2,
       label = "MAPPLE")
axislegend(ax)
fig
```

The fitted curve rises above the background near 10 Hz.
The second peak, near 2 Hz, is barely visible on this scale.

### Fitted values

[`betas`](@ref) gives the slope of each segment and [`breakfrequencies`](@ref) gives the frequency at which each segment ends.

```@example mapple
betas(m), breakfrequencies(m)
```

The fitted slope is close to −1.5. The last frequency marks the upper end of the fit, so a single entry means there is no change in slope.

[`peakparams_hz`](@ref) returns the center frequencies, full widths at half maximum, and heights above the background.

```@example mapple
peakparams_hz(m)
```

The two peaks have similar heights, but the background power is much higher at 2 Hz.
Only the broader peak, centered near 10.1 Hz, corresponds to the simulated oscillation.

### Controlling the fit

With automatic peak detection, `peak_threshold` sets the minimum prominence in robust standard deviations of the residuals (default 5).
To keep only the most prominent peak, set `peaks = 1`.

Specifying the number of segments changes how the model is fitted.
For example, `components = 1` gives an initial estimate for a single segment.
Use [`fit!`](@ref) to refine the model in place, here with the slope fixed at −1.5.

```@example mapple
m2 = fit(MAPPLE, Slog; components = 1, peaks = 1)   # a rough fit
fit!(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
betas(m2), peakcentres(m2)
```

`w = true` weights each squared residual by the [local spacing in log frequency](@ref logweights).
The initial peak detection ignores the weights, so noise in an unbinned spectrum can still give spurious peaks.

When `components` is an integer, pass `w` to `fit!`. Passing it to `fit` gives an `ArgumentError`.

Automatic selection (`components = :auto`) includes refinement. Pass `w` directly to `fit` and group the other options in `refine`.
For example, `refine = (; multistart = 4)` adds four fits from random starting values.

### Fixed parameters

[`freelabels`](@ref) lists the names of the free parameters in a fitted model.

```@example mapple
freelabels(m, Slog)
```

Pair each name in `fix` with a value in the units of the model parameters.
The model stores frequencies and amplitudes as base-10 logarithms.
For example, `"components[1].log_f_stop" => log10(30)` fixes the first break at 30 Hz in a model with at least two segments.
For a Gaussian centered at frequency `f` with standard deviation `σ`, the width parameter `log_σ` is `atanh(σ / f)`.

With automatic segment selection, pass the pairs to `fit` inside `refine`, e.g., `refine = (; fix = ["components[1].β" => -1.5])`.
Each label applies only to models containing that parameter. If no candidate contains the parameter, `fit` throws an error.
Fixed parameters do not contribute to the BIC penalty.

### Uncertainty

[`stderror`](@ref) estimates standard errors in the same units as the fitted parameters.
Use [`vcov`](@ref) for the covariance matrix. Both functions require `Optim` and `ForwardDiff`.

```@example mapple
se = stderror(m, Slog)
se.log_A, se.components[1].β
```

For `m2`, pass the same `w` and `fix` as in the fit.

```@example mapple
se2 = stderror(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
se2.log_A, se2.components[1].β
```

The fixed slope has zero standard error. Use `freelabels` with the same `fix` to find the order of the free parameters in the covariance matrix.

!!! warning "Errors for an averaged spectrum"
    These estimates assume independent residuals of equal variance.
    Positive correlations between adjacent bins can lead to underestimated errors.
    To estimate variation across recordings, resample independent recordings and repeat the fit.

### Plain vectors

[`fit_mapple`](@ref) takes vectors of log-10 frequencies and log-10 power.
To refine the initial estimate with the options of `fit!`, pass the estimate as the third argument.

```@example mapple
f = collect(lookup(Slog, 𝑓))
log_f, log_s = log10.(f), log10.(parent(Slog))
init = fit_mapple(log_f, log_s; components = 1)
params = fit_mapple(log_f, log_s, init; fix = ["components[1].β" => -2.0])
params.components[1].β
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
