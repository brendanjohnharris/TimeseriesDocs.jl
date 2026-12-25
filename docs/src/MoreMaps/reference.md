```@meta
CurrentModule = MoreMaps
```

# Reference

`Chart(; backend, progress, leaf, expansion)` holds the settings of a map, which are explained in
[Basics](index.md#Basics). You can also give the values without keywords, in any order. The default
expansion, `NoExpansion()`, pairs the inputs element by element.

```@index
Pages = ["reference.md"]
```

```@autodocs
Modules=[MoreMaps,
    Base.get_extension(MoreMaps, :DaggerExt),
    Base.get_extension(MoreMaps, :TermExt),
    Base.get_extension(MoreMaps, :ProgressLoggingExt),
    Base.get_extension(MoreMaps, :OhMyThreadsExt),
    Base.get_extension(MoreMaps, :PolyesterExt),
    Base.get_extension(MoreMaps, :DimensionalDataExt)]
```
