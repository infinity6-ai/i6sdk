import inspect
import json
import os
import sys
from typing import Any, Dict, List

from i6sdkpy import sdkapis
from i6sdkpy.config import SdkConfig


class MockInvoker:
    def __init__(self):
        self.last_kwargs = {}

    def invoke_result(self, **kwargs):
        self.last_kwargs = kwargs
        # Return a dummy resp
        class DummyResp:
            ok = True
            def parse(self): return {}
        return DummyResp()


class MockServices:
    def __init__(self):
        self._config = SdkConfig(
            serv_urls={
                "decsuite": "https://decsuite.test",
                "tfinfer": "https://tfinfer.test",
                "userz": "https://userz.test",
            }
        )
        self._invoker = MockInvoker()

    def config(self):
        return self._config

    def invoker(self):
        return self._invoker

    # For SdkFuncs, return mock clients that just record calls
    class MockClient:
        def __init__(self, name):
            self.name = name
            self.last_call = {}

        def __getattr__(self, method_name):
            def wrapper(*args, **kwargs):
                self.last_call = {"method": method_name, "args": args, "kwargs": kwargs}
                
                # Mock return value
                client_name = self.name
                class DummyData:
                    def to_dict(self): return {"mock": "data", "source": f"{client_name}.{method_name}"}
                    def __repr__(self): return f"DummyData({client_name}.{method_name})"
                    def __str__(self): return f"DummyData({client_name}.{method_name})"
                return DummyData()
            return wrapper

    def auth(self): return self.MockClient("auth")
    def dash(self): return self.MockClient("dash")
    def infer(self): return self.MockClient("infer")
    def ingest(self): return self.MockClient("ingest")
    def tokens(self): return self.MockClient("tokens")


def extract_public_names(module_or_class) -> List[str]:
    return sorted([n for n in dir(module_or_class) if not n.startswith("_")])


def extract_class_surface(cls) -> Dict[str, Any]:
    surface = {"doc": cls.__doc__, "methods": {}}
    for name in extract_public_names(cls):
        attr = getattr(cls, name)
        if callable(attr):
            try:
                sig = str(inspect.signature(attr))
            except ValueError:
                sig = "unknown"
            
            # Remove memory address from docstring if any
            doc = attr.__doc__ or ""
            
            surface["methods"][name] = {
                "signature": sig,
                "doc": doc
            }
    return surface

def serialize_value(v):
    # Just to handle any non-serializable stuff
    try:
        json.dumps(v)
        return v
    except TypeError:
        return str(v)

def run_snapshot():
    snapshot = {
        "exports": {
            "__all__": getattr(sdkapis, "__all__", []),
            "sdkapis": extract_public_names(sdkapis),
            "sdkapis.apis": extract_public_names(sdkapis.apis),
            "sdkapis.sdkfuncs": extract_public_names(sdkapis.sdkfuncs),
            "sdkapis.types": extract_public_names(sdkapis.types),
        },
        "classes": {},
        "api_calls": {},
        "func_calls": {},
    }

    # Classes to inspect
    api_classes = [
        sdkapis.Apis, sdkapis.ApiSamples,
        sdkapis.DatasetApis, sdkapis.DatasetApiSamples,
        sdkapis.IngestApis, sdkapis.IngestApiSamples,
        sdkapis.PipeApis, sdkapis.PipeApiSamples,
        sdkapis.TfApis, sdkapis.TfApiSamples,
        sdkapis.UserApis, sdkapis.UserApiSamples,
        getattr(sdkapis.apis, "DummyApis", None),
        getattr(sdkapis.apis, "DummyApiSamples", None),
    ]
    func_classes = [
        sdkapis.SdkFuncs, sdkapis.FuncSamples,
        sdkapis.AuthFuncs, sdkapis.AuthFuncSamples,
        sdkapis.DashFuncs, sdkapis.DashFuncSamples,
        sdkapis.InferFuncs, sdkapis.InferFuncSamples,
        sdkapis.IngestFuncs, sdkapis.IngestFuncSamples,
        sdkapis.RelevanceFuncs, sdkapis.RelevanceFuncSamples,
        sdkapis.TokensFuncs, sdkapis.TokensFuncSamples,
    ]

    for cls in api_classes + func_classes:
        if cls is not None:
            snapshot["classes"][cls.__name__] = extract_class_surface(cls)

    services = MockServices()
    
    # Test API calls on Groups
    api_groups = [
        ("dataset", sdkapis.DatasetApis(services), sdkapis.DatasetApiSamples()),
        ("ingest", sdkapis.IngestApis(services), sdkapis.IngestApiSamples()),
        ("pipe", sdkapis.PipeApis(services), sdkapis.PipeApiSamples()),
        ("tf", sdkapis.TfApis(services), sdkapis.TfApiSamples()),
        ("user", sdkapis.UserApis(services), sdkapis.UserApiSamples()),
    ]
    if hasattr(sdkapis.apis, "DummyApis"):
        api_groups.append(("dummy", getattr(sdkapis.apis, "DummyApis")(services), getattr(sdkapis.apis, "DummyApiSamples")()))

    for group_name, api_client, samples in api_groups:
        for method_name in extract_public_names(api_client):
            if method_name == "samples":
                continue
            sample_method = getattr(samples, method_name, None)
            if not sample_method:
                continue
            
            sample_req = sample_method()
            method = getattr(api_client, method_name)
            
            # call method
            services._invoker.last_kwargs = {}
            if "req" in inspect.signature(method).parameters:
                method(req=sample_req, opts={"labels": {"test_opt": "1"}})
            else:
                method(opts={"labels": {"test_opt": "1"}})
            
            kw = services._invoker.last_kwargs
            kw_clean = {k: serialize_value(v) for k, v in kw.items()}
            snapshot["api_calls"][f"{group_name}.{method_name}"] = kw_clean
            
    # Test flat API calls
    flat_apis = sdkapis.Apis(services)
    flat_api_samples = sdkapis.ApiSamples()
    for method_name in extract_public_names(flat_apis):
        if method_name in ("samples", "dataset", "ingest", "pipe", "tf", "user", "dummy"):
            continue
        sample_method = getattr(flat_api_samples, method_name, None)
        if not sample_method:
            continue
            
        sample_req = sample_method()
        method = getattr(flat_apis, method_name)
        
        services._invoker.last_kwargs = {}
        if "req" in inspect.signature(method).parameters:
            method(req=sample_req, opts={"labels": {"flat": "1"}})
        else:
            method(opts={"labels": {"flat": "1"}})
            
        kw = services._invoker.last_kwargs
        kw_clean = {k: serialize_value(v) for k, v in kw.items()}
        snapshot["api_calls"][f"flat.{method_name}"] = kw_clean

    # Test SDKFunc calls on Groups
    func_groups = [
        ("auth", sdkapis.AuthFuncs(services), sdkapis.AuthFuncSamples()),
        ("dash", sdkapis.DashFuncs(services), sdkapis.DashFuncSamples()),
        ("infer", sdkapis.InferFuncs(services), sdkapis.InferFuncSamples()),
        ("ingest", sdkapis.IngestFuncs(services), sdkapis.IngestFuncSamples()),
        ("relevance", sdkapis.RelevanceFuncs(services), sdkapis.RelevanceFuncSamples()),
        ("tokens", sdkapis.TokensFuncs(services), sdkapis.TokensFuncSamples()),
    ]
    for group_name, func_client, samples in func_groups:
        for method_name in extract_public_names(func_client):
            if method_name == "samples":
                continue
            sample_method = getattr(samples, method_name, None)
            if not sample_method:
                continue
                
            sample_req = sample_method()
            method = getattr(func_client, method_name)
            
            # call method
            try:
                ret = method(req=sample_req)
            except Exception as e:
                ret = str(e)
            
            snapshot["func_calls"][f"{group_name}.{method_name}"] = {"ret": serialize_value(ret)}

    # Test flat SDKFunc calls
    flat_funcs = sdkapis.SdkFuncs(services)
    flat_func_samples = sdkapis.FuncSamples()
    for method_name in extract_public_names(flat_funcs):
        if method_name in ("samples", "auth", "dash", "infer", "ingest", "relevance", "tokens"):
            continue
        sample_method = getattr(flat_func_samples, method_name, None)
        if not sample_method:
            continue
            
        sample_req = sample_method()
        method = getattr(flat_funcs, method_name)
        
        try:
            ret = method(req=sample_req)
        except Exception as e:
            ret = str(e)
            
        snapshot["func_calls"][f"flat.{method_name}"] = {"ret": serialize_value(ret)}

    return snapshot

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "generate":
        snap = run_snapshot()
        out_path = os.path.join(os.path.dirname(__file__), "surface_baseline.json")
        with open(out_path, "w") as f:
            json.dump(snap, f, indent=2, sort_keys=True)
        print(f"Generated {out_path}")
    elif len(sys.argv) > 1 and sys.argv[1] == "check":
        snap = run_snapshot()
        in_path = os.path.join(os.path.dirname(__file__), "surface_baseline.json")
        with open(in_path, "r") as f:
            baseline = json.load(f)
            
        # Serialize snap to str then parse back so all tuples -> lists
        snap_json = json.loads(json.dumps(snap))
        
        if snap_json == baseline:
            print("OK: Surface matches baseline.")
            sys.exit(0)
        else:
            print("FAIL: Surface does not match baseline!")
            
            import difflib
            diff = list(difflib.unified_diff(
                json.dumps(baseline, indent=2, sort_keys=True).splitlines(),
                json.dumps(snap_json, indent=2, sort_keys=True).splitlines(),
                fromfile='baseline', tofile='current'
            ))
            for line in diff:
                print(line)
            sys.exit(1)
