```@raw html
---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "TimeseriesTools"
  text: "Time-series analysis in Julia"
  tagline: "Prepare, analyze, and plot regular, irregular, and multivariate time series."
  image:
    src: /logo.png
    alt: TimeseriesTools logo.
  actions:
    - theme: brand
      text: Get started
      link: /quickstart
    - theme: alt
      text: Tutorial
      link: /TimeseriesTools/tutorial
    - theme: alt
      text: Gallery
      link: "#Gallery"
    - theme: alt
      text: View on GitHub
      link: https://github.com/brendanjohnharris/TimeseriesTools.jl

features:
  - icon: 🧰
    title: TimeseriesTools
    details: A data type for time series, and functions for spectra, spike trains, filtering, resampling, and missing data.
    link: /TimeseriesTools/index
  - icon: 📈
    title: TimeseriesMakie
    details: Makie plots of time series, spectra, spike rasters, and trajectories.
    link: /TimeseriesMakie/index
  - icon: ⚖️
    title: Normalization
    details: Normalize arrays, combine several methods, and undo the normalization later.
    link: /Normalization/index
  - icon: 🗺️
    title: MoreMaps
    details: Run Julia's map in parallel, with progress messages, or over nested arrays.
    link: /MoreMaps/index
---
```

```@raw html
<p style="margin-bottom:2cm"></p>

<div class="vp-doc" style="width:max(80%, min(100%, 640px)); margin:auto">
```

## Features

- **[Labeled arrays](TimeseriesTools/base/arrays.md)**: keep values, time points, spatial coordinates, units, and
  metadata together in one array, which is built on `DimensionalData.jl`.
- **[Kinds of time series](TimeseriesTools/base/timeseries.md)**: use separate types for regular, irregular, and
  multivariate series, and write functions for one kind or for all kinds.
- **[Units](TimeseriesTools/base/unitful.md)**: attach units from `Unitful.jl`, so that amplitudes, frequencies, and
  powers stay consistent.
- **[Dates](TimeseriesTools/base/dates.md)**: use dates as time points, also when you cut a series into windows,
  repair its time axis, or save it to a file.
- **[Files](TimeseriesTools/base/io.md)**: read recordings from a `.csv` file, and save a series together with its
  times, labels, and metadata.
- **[Spectra and spectrograms](TimeseriesTools/analysis/spectra.md)**: compute the power at each frequency, for the
  whole series or over time.
- **[Spectral fits](TimeseriesTools/analysis/peaks.md)**: describe a spectrum by a few parameters.
- **[Filters](TimeseriesTools/analysis/filtering.md)**: keep one range of frequencies, and get its amplitude and phase
  over time (the analytic signal).
- **[Resampling and missing data](TimeseriesTools/analysis/interpolation.md)**: move a series to new time points,
  change its sampling rate, and fill gaps.
- **[Feature extraction and classification](TimeseriesTools/analysis/features.md)**: describe each series by a few
  numbers, and classify time series by these numbers. The features come from separate packages, such as `Catch22.jl`.
- **[Building feature sets](TimeseriesTools/analysis/featuresets.md)**: combine features of your own with those of
  other packages, and compare pairs of channels.
- **[Spike trains](TimeseriesTools/analysis/spiketrains.md)**: analyze event times, such as the spikes of a neuron.
- **[Surrogate data](TimeseriesTools/analysis/surrogates.md)**: make randomized copies of a series, with the separate
  package `TimeseriesToolsSurrogates.jl`.
- **[Plots](TimeseriesMakie/recipes.md)**: draw series, spectra, spike rasters, and trajectories with `Makie.jl`.
- **[Extensions](TimeseriesTools/extensions.md)**: load a large package, such as `DSP.jl`, only if you call a function
  that needs this package. If you forget, the error message of most functions names the package to load.

## Gallery

The current versions of the packages draw these figures when the pages are built. Each caption links to the
page that explains the figure.

```@setup gallery
using TimeseriesTools, TimeseriesMakie, TimeseriesToolsSurrogates, Normalization, Catch22
using CairoMakie, Foresight, Unitful, Random, Statistics
using DSP, DataInterpolations, Distributions, ContinuousWavelets, Optim, Autocorrelations
import TimeseriesMakie: kinetic, kinetic!, trajectory, trajectory!
Makie.set_theme!(Foresight.foresight(); linecap = :butt,   # round ends would show as dots in a trail
    Kinetic = (; basewidth = 1.5))                         # the line widths of the Makie default theme
Random.seed!(1)
```

```@raw html
<div class="gallery">
```

```@raw html
<figure>
```

```@example gallery
t = range(0, 20; step = 0.005) * u"s" # hide
x = colorednoise(t; α = 2.0) * u"V" # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
plot!(ax, x) # hide
fig # hide
```

**[A labeled series](TimeseriesTools/base/timeseries.md)**. Brown noise, stored with its times in seconds
and its values in volts. `plot` reads both units from the series.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
pink = colorednoise(0.0:0.001:100.0; α = 1.0) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10) # hide
plotspectrum!(ax, powerspectrum(pink, 0.1)) # hide
fig # hide
```

**[Power spectrum](TimeseriesTools/analysis/spectra.md)**. The power of pink noise at each frequency.
`plotspectrum` sets the logarithmic axes, the limits, and the labels.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tw = 0:0.002:4 # hide
xw = Timeseries(sin.(2π * 5 .* tw) .+ (tw .> 2) .* sin.(2π * 20 .* tw), tw) # hide
W = waveletspectrogram(xw; pass = 40)[𝑓 = 1 .. 40] # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Frequency (Hz)") # hide
heatmap!(ax, times(W), freqs(W), parent(abs.(W)); colormap = :viridis) # hide
fig # hide
```

**[Wavelet spectrogram](TimeseriesTools/analysis/spectra.md#Wavelet-spectrograms)**. The frequencies in a
series over time: a 5 Hz tone, joined by a 20 Hz tone at two seconds.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tf = 0:0.001:5 # hide
xf = Timeseries((1 .+ 0.5 .* sin.(2π * 0.5 .* tf)) .* sin.(2π * 10 .* tf) .+ 0.5 .* randn(length(tf)), tf) # hide
xb = bandpass(xf, [8, 12]) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)") # hide
lines!(ax, xf; color = (:gray, 0.5)) # hide
lines!(ax, xb) # hide
lines!(ax, analyticamplitude(xb); color = :black, linewidth = 2) # hide
fig # hide
```

**[Band-pass filter and envelope](TimeseriesTools/analysis/filtering.md)**. A noisy 10 Hz tone of varying
strength (gray), its band from 8 Hz to 12 Hz (blue), and the envelope of that band, the analytic amplitude
(black).

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
td = 0:0.001:4 # hide
xd = Timeseries(sin.(2π * 3 .* td) .+ sin.(2π * 130 .* td), td) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power", yscale = log10) # hide
lines!(ax, powerspectrum(downsample(xd, 10), 1.0); label = "antialias = true") # hide
lines!(ax, powerspectrum(downsample(xd, 10; antialias = false), 1.0); linestyle = :dash, label = "antialias = false") # hide
axislegend(ax) # hide
fig # hide
```

**[Downsampling](TimeseriesTools/analysis/interpolation.md#Lower-sampling-rates)**. Two tones, at 3 Hz and
130 Hz, after the sampling rate is reduced from 1 kHz to 100 Hz. `downsample` filters the 130 Hz tone out.
Without the filter (dashed), the tone turns up at 30 Hz.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
vi = sin.(0.0:0.1:9.9); vi[30:38] .= NaN; vi[60:63] .= NaN # hide
g = Timeseries(vi, 0.0:0.1:9.9) # hide
gaps = isnan.(parent(g)) # hide
filled = impute(g) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
lines!(ax, filled; color = (:gray, 0.6), label = "impute") # hide
scatter!(ax, g; markersize = 7, label = "data") # hide
scatter!(ax, collect(times(g))[gaps], parent(filled)[gaps]; color = :crimson, marker = :xcross, markersize = 11, label = "filled") # hide
axislegend(ax; position = :lb) # hide
fig # hide
```

**[Missing values](TimeseriesTools/analysis/interpolation.md#Missing-values)**. Two gaps, marked
as `NaN`, and the values that `impute` fills in (crosses). The new values lie on an Akima spline, a smooth
curve through the other samples.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tm = 0:0.001:300 # hide
ϕ = 2π .* (10 .* tm .+ (0.5 / (2π * 0.05)) .* (1 .- cos.(2π * 0.05 .* tm))) # hide
xm = colorednoise(tm; α = 1.5) .+ 0.5 .* sin.(ϕ) # hide
Sm = logsample(powerspectrum(xm, 0.05)[𝑓 = 1 .. 200]) # hide
m = fit(MAPPLE, Sm; peaks = 1) # hide
fm = collect(lookup(Sm, 𝑓)) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10, xticks = [1, 10, 100], xlabel = "Frequency (Hz)", ylabel = "Power") # hide
scatter!(ax, fm, collect(parent(Sm)); markersize = 9, color = (:gray, 0.6)) # hide
lines!(ax, fm, predict(m, fm); color = :crimson, linewidth = 2) # hide
fig # hide
```

**[MAPPLE spectral fit](TimeseriesTools/analysis/peaks.md)**. A power-law spectrum with a rhythm at 10 Hz,
sampled at logarithmically spaced frequencies (points). The fitted model (line) is a broken power law
plus Gaussian peaks.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
fs = 0.5:0.5:60 # hide
average(shape, scale) = mean(powerspectrum(gammarenewal(4000, shape, scale), fs; method = :schild) for _ in 1:100) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power") # hide
lines!(ax, average(2.0, 0.025); label = "gamma, shape 2") # hide
lines!(ax, average(1.0, 0.05); label = "Poisson") # hide
ax2 = Axis(fig[1, 2]; xscale = log10, xlabel = "Bin width (s)", ylabel = "Fano factor", xticks = ([0.1, 1, 10], ["0.1", "1", "10"])) # hide
lines!(ax2, fano_factor(gammarenewal(4000, 2.0, 0.025))) # hide
lines!(ax2, fano_factor(gammarenewal(4000, 1.0, 0.05))) # hide
Legend(fig[2, 1:2], ax; orientation = :horizontal, framevisible = false) # hide
fig # hide
```

**[Spike spectrum and Fano factor](TimeseriesTools/analysis/spiketrains.md)**. Two random spike
trains with the same rate: gamma renewal, which is more regular, and Poisson. Regular firing lowers the
power at low frequencies, and the Fano factor: the variance of the spike counts divided by the mean.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
rates = shuffle(range(2, 20, length = 40)) # hide
spikes = map(rates) do r # hide
    s = cumsum(randexp(300) ./ r) # background spikes at rate r # hide
    sort(vcat(s[s .< 10], 4 .+ 0.1 .* randn(round(Int, 2r)))) # plus a burst at 4 s # hide
end # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Neuron") # hide
spikeraster!(ax, spikes; sortby = :rate) # hide
fig # hide
```

**[Spike raster](TimeseriesMakie/recipes.md#Spike-raster)**. The spikes of 40 neurons, one row per neuron,
sorted by firing rate. All neurons share a burst at four seconds.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Spikes / s") # hide
psth!(ax, reduce(vcat, spikes); binwidth = 0.25) # hide
fig # hide
```

**[Peri-stimulus time histogram](TimeseriesMakie/recipes.md#PSTH)**. The spikes of the same 40 neurons,
counted together in time bins. The burst at four seconds stands out.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
φ = 0:0.05:(8π) |> reverse # hide
zc = φ .* exp.(φ .* im) # hide
xs, ys = real.(zc), imag.(zc) # hide
zs = xs .* ys ./ 10 # hide
limits = (extrema(xs), extrema(ys), extrema(zs)) # hide
fig = Figure(size = (520, 400)) # hide
ax = Axis3(fig[1, 1]; limits) # hide
trajectory!(ax, xs, ys, zs; color = :speed, linewidth = 2) # hide
shadows!(ax, xs, ys, zs; limits, color = (:gray, 0.6), linewidth = 0.7) # hide
fig # hide
```

**[Trajectory with shadows](TimeseriesMakie/recipes.md#Trajectory)**. A spiral in three dimensions, colored
by speed, with its projections on the sides of the axis box.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
xt = 0:0.1:10 # hide
yt = range(0, π, length = 6) # hide
Z = stack([sin.(xt .+ i) for i in yt]) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
p = traces!(ax, xt, yt, Z; spacing = :even, offset = 1.5) # hide
Colorbar(fig[1, 2], p) # hide
fig # hide
```

**[Traces](TimeseriesMakie/recipes.md#Traces)**. The columns of a matrix as lines, shifted so that each line
has its own lane.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tk = range(0, 1, length = 3000) # hide
chirp = sin.(2π .* (1 .+ 12 .* tk) .* tk) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
hidedecorations!(ax) # hide
kinetic!(ax, tk, chirp) # hide
fig # hide
```

**[Kinetic](TimeseriesMakie/recipes.md#Kinetic)**. A chirp, a tone of rising frequency. The line is as wide as
the curve leaves room for, so that dense parts stay readable.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
hidedecorations!(ax) # hide
trail!(ax, xs, ys; color = 1:length(xs), n_points = 300) # hide
fig # hide
```

**[Trail](TimeseriesMakie/recipes.md#Trail)**. A path that fades out toward its older points, for
animations.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
ts = 0:0.001:20 # hide
xs2 = colorednoise(ts; α = 1.0) .+ sin.(2π * 8 .* ts) # hide
s2 = surrogenerator(xs2, NDAAFT())() # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10, xlabel = "Frequency (Hz)", ylabel = "Power") # hide
lines!(ax, powerspectrum(xs2, 0.1)[2:end]; label = "original") # hide
lines!(ax, powerspectrum(s2, 0.1)[2:end]; linestyle = :dash, label = "surrogate") # hide
axislegend(ax) # hide
fig # hide
```

**[Surrogate data](TimeseriesTools/analysis/surrogates.md)**. A surrogate is a randomized copy that keeps some
properties of the original. An `NDAAFT` surrogate follows the power spectrum, including the peak at 8 Hz.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tf = 0:0.01:10 # hide
rhythm() = 0.4 .* sin.(2π .* (2 .* tf .+ rand())) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "low_freq_power", ylabel = "forecast_error") # hide
for (label, signal) in ("noise" => () -> 0, "weak rhythm in noise" => rhythm) # hide
    X = Timeseries(stack(randn(length(tf)) .+ signal() for _ in 1:50), tf, Obs(1:50)) # hide
    scatter!(ax, parent(c22[[:low_freq_power, :forecast_error]](X)); label) # hide
end # hide
axislegend(ax) # hide
fig # hide
```

**[Feature extraction](TimeseriesTools/analysis/features.md)**. Each point is one time series, described by
two of the 22 features of `Catch22.jl`. The two features separate series with a weak rhythm in noise from
series of noise alone.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
ta = 0:0.01:60 # hide
xa = Timeseries(sin.(2π .* ta) .+ randn(length(ta)), ta) # hide
r = fftacf(xa, 0:300; demean = true, normalize = true) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Lag (s)", ylabel = "Autocorrelation") # hide
lines!(ax, times(r), collect(r)) # hide
fig # hide
```

**[Autocorrelation](TimeseriesTools/analysis/stats.md)**. The correlation of a series with a copy delayed by a
lag, here for a 1 Hz rhythm in strong noise. The noise adds little beyond lag zero, while the rhythm returns
with every period.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
xn = 1.25 .* randn(300) .+ 1.0 # hide
yn = normalize(xn, fit(Sigmoid, xn)) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Input", ylabel = "Output") # hide
scatter!(ax, xn, yn; markersize = 6, color = (:black, 0.5)) # hide
fig # hide
```

**[Normalization](Normalization/index.md)**. A `Sigmoid` normalization maps the input to values between 0
and 1.

```@raw html
</figure>
```

```@raw html
</div>
```

```@example gallery
Makie.set_theme!() # hide
nothing # hide
```

## Package versions

These pages describe the `main` branch of each package. Every example that shows a result was run with
these versions when the pages were built:

```@example versions
using TimeseriesTools, TimeseriesMakie, Normalization, MoreMaps, TimeseriesToolsSurrogates, Catch22, TimeseriesFeatures, Markdown # hide
rows = ["| Package | Version |", "|:---|:---|"] # hide
for m in (TimeseriesTools, TimeseriesTools.TimeseriesBase, TimeseriesMakie, Normalization, MoreMaps, TimeseriesToolsSurrogates, Catch22, TimeseriesFeatures) # hide
    push!(rows, "| [`$(nameof(m))`](https://github.com/brendanjohnharris/$(nameof(m)).jl) | $(pkgversion(m)) |") # hide
end # hide
Markdown.parse(join(rows, "\n")) # hide
```

A version can appear here before `Pkg.add` installs it. To see what is new in each version, read the
changelogs of [`TimeseriesTools`](TimeseriesTools/changelog.md),
[`TimeseriesBase`](TimeseriesTools/base/changelog.md), and [`MoreMaps`](MoreMaps/changelog.md).


```@raw html
</div>
```
