```@meta
CurrentModule = MoreMaps
```

# Reference

[Basics](index.md#Basics) lists the defaults for [`Chart`](@ref).
For examples of a custom backend and a progress logger, see [Extending MoreMaps](interface.md).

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
