```@meta
CurrentModule = TimeseriesBase
```

# Input/output

[`savetimeseries`](@ref) and [`loadtimeseries`](@ref) write and read a time series, choosing
the format from the file extension. `.jld2` is lossless and is the default choice; it needs
[`JLD2`](https://github.com/JuliaIO/JLD2.jl) loaded. `.tsv` writes a plain-text table with a
small header, for anything that is not Julia.

```@example io
using TimeseriesTools, Unitful, JLD2
x = Timeseries(rand(5), (0.0:0.1:0.4) * u"s") * u"V"
dir = mktempdir()
savetimeseries(joinpath(dir, "x.jld2"), x)
y = loadtimeseries(joinpath(dir, "x.jld2"))
y == x
```

`savets`/`loadts` are short aliases.

## Text files

A `.tsv` file has a four-line `#` header (name, metadata, reference dimensions, variable
names) followed by a table whose first column is time. Units are stripped from the cells and
recorded in the metadata header, and a `Dates` time column travels the same way, so both are
restored on load.

```@example io
savetimeseries(joinpath(dir, "x.tsv"), x)
print(read(joinpath(dir, "x.tsv"), String))
```

```@example io
z = loadtimeseries(joinpath(dir, "x.tsv"))
unit(z), timeunit(z), z isa RegularTimeseries, regularize(z) == x
```

The text format does not keep everything:

- The time lookup comes back as a vector rather than a range, so the result is no longer a
  `RegularTimeseries`. [`regularize`](@ref) restores the range. A series over dates must be
  relabeled first: `regularize(relabel(z, 𝑡 => times(z)))`. Steps of months or years cannot be restored.
- The name and the metadata keys come back as strings, as in `metadata(z)["subject"]`. The name is lost
  if the values have units.
- Integers and Booleans usually come back as `Float64`, so a reloaded spike train is no longer a
  [`SpikeTrain`](@ref). `missing` and complex values come back as strings.
- Labels are read back as Julia code: `"V1"` becomes the symbol `:V1`, and `"ch-1"` the expression
  `ch - 1`. A label with a space or a unit stops the file from loading.
- Reference dimensions are written but not read back.
- Compound units, such as `m/s` or `V^2/Hz`, stop the file from loading, as do powers such as `V^2` on
  macOS. Strip them first with [`ustripall`](@ref).
- Only series of one or two dimensions can be saved and read back.

Use `.jld2` when any of these matter.

## Files from other programs

[`loadtimeseries`](@ref) expects the layout that [`savetimeseries`](@ref) writes. To use a table from
another program, read its columns and pass them to [`Timeseries`](@ref):

```@example io
using DelimitedFiles
file = joinpath(dir, "recording.csv")
write(file, "time,V1,CA1\n0.0,1.2,0.3\n0.1,1.1,0.5\n0.2,0.9,0.4\n")
table, header = readdlm(file, ','; header = true)
channels = Var(String.(header[2:end]))
r = regularize(Timeseries(table[:, 2:end], table[:, 1], channels))
r[Var = At("CA1")]
```

## Spectra and other arrays

`savetimeseries` accepts time series only. Save a spectrum, or several arrays in one file, with JLD2
directly:

```@example io
S = Spectrum(0.0:0.5:2.0, rand(5))
jldsave(joinpath(dir, "results.jld2"); S, x)
load(joinpath(dir, "results.jld2"), "S") == S
```

## Loading arrays with missing dimension types

JLD2 stores the full type of an array, including the types of its dimensions. If a file holds
a `ToolsArray` whose dimensions were defined with `@dim` in a package that is not loaded
when reading, a plain `JLD2.load` degrades the whole array to an opaque struct.
[`loadtoolsarray`](@ref) reconstructs it instead, replacing each absent dimension type by a
generic `Dim{name}` that carries the same lookup. [`toolsarray_typemap`](@ref) is the
underlying typemap, for use with `jldopen` on multi-key files.

```julia
using JLD2
x = loadtoolsarray("file.jld2", "x")    # the array saved under the name "x"
```

## Reference

```@docs
savetimeseries
savets
loadtimeseries
loadts
loadtoolsarray
toolsarray_typemap
```
