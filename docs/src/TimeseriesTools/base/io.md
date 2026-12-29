```@meta
CurrentModule = TimeseriesBase
```

# Saving and loading

To save a time series for use in another Julia session, use a `.jld2` file.
If you'd like to read the values in another program, you can write a [text file](#Text-files) instead.

## One time series

Let's save a voltage recording in a temporary folder.
Load [JLD2](https://github.com/JuliaIO/JLD2.jl) for the `.jld2` format, which preserves the series and its dimensions.

```@example io
using TimeseriesTools, Unitful, JLD2
x = Timeseries(rand(5), (0.0:0.1:0.4) * u"s") * u"V"
dir = mktempdir()                              # a temporary folder
savetimeseries(joinpath(dir, "x.jld2"), x)
y = loadtimeseries(joinpath(dir, "x.jld2"))
y == x
```

## Text files

[`savetimeseries`](@ref) chooses the format from the file extension.
Let's save the same recording with a `.tsv` extension and look inside the file.

```@example io
savetimeseries(joinpath(dir, "x.tsv"), x)
print(read(joinpath(dir, "x.tsv"), String))
```

The four lines beginning with `#` hold the name, metadata, reference dimensions, and dimension names.
The first column of the table contains the times.
Notice where the units went. They're in the header so that the cells contain just numbers.

[`loadtimeseries`](@ref) restores the units, but the times now form a vector.
For evenly spaced times we can recover the original range with [`regularize`](@ref).

```@example io
z = loadtimeseries(joinpath(dir, "x.tsv"))
unit(z), timeunit(z), z isa RegularTimeseries, regularize(z) == x
```

For a file with [dates](dates.md), relabel the time axis before fitting the range, as in `regularize(relabel(z, 𝑡 => times(z)))`.
This requires a fixed sampling period, so it won't recover a monthly or yearly range.

## Limits of text files

Use `.jld2` if you need to preserve Julia types.
For instance, a [spike train](../analysis/spiketrains.md) loses its type when its `Bool` values come back as numbers.

| Original | After loading `.tsv` |
|:---|:---|
| Name `:lfp` | `"lfp"`, lost if the values have units |
| Metadata key `:subject` | `"subject"` |
| Integers and `Bool` | Usually `Float64` |
| `missing` and complex numbers | Strings |
| Column labels `"V1"` and `"ch-1"` | Symbol `:V1` and expression `ch - 1` |
| Reference dimensions, e.g. the channel you selected | Omitted |

Column labels are parsed as Julia expressions, so avoid spaces and units in the labels.
Use `.jld2` for more than two dimensions.
Compound units such as `m/s` and `V^2/Hz` can fail to load, as can powers such as `V^2` printed with superscripts (the default on macOS).
You can remove units with [`ustripall`](@ref) before saving.

## Files from other programs

`loadtimeseries` expects a file written by `savetimeseries`.
For a CSV file you can read the columns with `readdlm` and pass them to [`Timeseries`](@ref).
Here's a recording with two channels and the times in the first column.

```@example io
using DelimitedFiles
file = joinpath(dir, "recording.csv")          # a small example file
write(file, "time,V1,CA1\n0.0,1.2,0.3\n0.1,1.1,0.5\n0.2,0.9,0.4\n")

table, header = readdlm(file, ','; header = true)
t = table[:, 1]
channels = Var(String.(header[2:end]))         # "V1" and "CA1"
r = regularize(Timeseries(table[:, 2:end], t, channels))
r[Var = At("CA1")]
```

If a measurement is missing, `readdlm` can give you an empty string or a marker such as `NA`.
Let's put a gap in the second channel and replace any nonnumeric cells with `NaN`.

```@example io
write(file, "time,V1,CA1\n0.0,1.2,0.3\n0.1,1.1,NA\n0.2,0.9,0.4\n")
table, header = readdlm(file, ','; header = true)
t = Float64.(table[:, 1])
data = [v isa Number ? Float64(v) : NaN for v in table[:, 2:end]]
```

With `DataInterpolations` loaded, you can [impute missing values](../analysis/interpolation.md#Missing-values).
If entire rows are missing, `regularize` can't fill the gaps in the time axis.
Use [`resample`](../analysis/interpolation.md#New-time-points) to specify the times you want.

## Spectra and several arrays

`savetimeseries` takes a time series. To store a spectrum alongside it in the same file, use `jldsave` directly.

```@example io
S = Spectrum(0.0:0.5:2.0, rand(5))
jldsave(joinpath(dir, "results.jld2"); S, x)
load(joinpath(dir, "results.jld2"), "S") == S
```

## Missing dimension types

What if the package defining one of your custom dimensions isn't loaded when you open the file?
[`loadtoolsarray`](@ref) substitutes a generic `Dim{name}` with the same labels for each missing type.

In our file all the dimension types are available, so we get the original series back.

```@example io
loadtoolsarray(joinpath(dir, "results.jld2"), "x") == x
```

To read several arrays this way, pass `typemap = toolsarray_typemap` to `jldopen`.

## Reference

```@docs
savetimeseries
savets
loadtimeseries
loadts
loadtoolsarray
toolsarray_typemap
```
