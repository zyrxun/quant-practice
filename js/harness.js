/* Python that runs the tests and explains errors in plain words. */
window.HARNESS = String.raw`
import sys, io, json, copy, traceback, contextlib

class _TooLong(Exception):
    pass

_LIMIT = 1000000

def _tracer():
    n = [0]
    def tr(frame, event, arg):
        n[0] += 1
        if n[0] > _LIMIT:
            raise _TooLong()
        return tr
    return tr

_TIPS = {
    "IndexError": "you asked for a position that doesn't exist. Check your range and any i+1 or i-1.",
    "NameError": "a name isn't defined. Check the spelling, and that you set the variable (like total = 0) before using it.",
    "TypeError": "two things of the wrong kind met. For example a list where a number was expected, or nums(i) instead of nums[i].",
    "UnboundLocalError": "you used a variable before giving it a value. Set it (like total = 0) before the loop.",
    "ZeroDivisionError": "you divided by zero. Could the list be empty?",
    "KeyError": "that key isn't in the dictionary yet. Use counts.get(x, 0).",
    "AttributeError": "that kind of value doesn't have that method. Check the spelling, like .append or .split.",
    "IndentationError": "the spaces at the start of a line are off. Lines inside a def, for or if need 4 more spaces than the line above.",
    "TabError": "you mixed tabs and spaces. Use the Tab key here, it types 4 spaces.",
    "SyntaxError": "check for a missing colon at the end of def/for/if lines, a missing bracket or quote, or = where you meant ==.",
}

def _where(e):
    line = None
    for fr in traceback.extract_tb(e.__traceback__):
        if fr.filename == "your_code.py":
            line = fr.lineno
    return line

def _fmt(e):
    if isinstance(e, _TooLong):
        return "Stopped: your code ran too long. Is there a loop that never ends?"
    line = _where(e)
    msg = type(e).__name__ + ": " + str(e)
    if line:
        msg += "   (line " + str(line) + ")"
    tip = _TIPS.get(type(e).__name__)
    if tip:
        msg += "\nTip: " + tip
    return msg

def _syntax_msg(e):
    m = type(e).__name__ + " on line " + str(e.lineno) + ": " + str(e.msg)
    if e.text:
        m += "\n    " + e.text.rstrip()
    tip = _TIPS.get(type(e).__name__) or _TIPS["SyntaxError"]
    m += "\nTip: " + tip
    return m

def _exec_user(code, buf):
    ns = {"__name__": "your_code"}
    compiled = compile(code, "your_code.py", "exec")
    sys.settrace(_tracer())
    try:
        with contextlib.redirect_stdout(buf):
            exec(compiled, ns)
    finally:
        sys.settrace(None)
    return ns

_KIND = {"int": "whole number (int)", "float": "decimal number (float)", "bool": "True/False value (bool)", "str": "string (str)", "list": "list", "dict": "dictionary", "tuple": "tuple"}

def _kind(v):
    return _KIND.get(type(v).__name__, type(v).__name__)

def _same(got, exp):
    if isinstance(exp, bool) or isinstance(got, bool):
        return type(got) is type(exp) and got == exp
    if isinstance(exp, (int, float)) and isinstance(got, (int, float)):
        return abs(got - exp) < 1e-9
    return got == exp

def _clean(text):
    lines = [l.rstrip() for l in text.strip("\n").split("\n")]
    return "\n".join(lines).strip("\n")

def _scratch(code):
    buf = io.StringIO()
    res = {"out": "", "error": None}
    try:
        _exec_user(code, buf)
    except SyntaxError as e:
        res["error"] = _syntax_msg(e)
    except BaseException as e:
        res["error"] = _fmt(e)
    res["out"] = buf.getvalue()
    return json.dumps(res)

def _run(code, fname, tests_json, mode):
    tests = json.loads(tests_json)
    res = {"error": None, "results": [], "top": ""}
    buf = io.StringIO()
    try:
        ns = _exec_user(code, buf)
    except SyntaxError as e:
        res["error"] = _syntax_msg(e)
        return json.dumps(res)
    except BaseException as e:
        res["error"] = _fmt(e)
        return json.dumps(res)
    res["top"] = buf.getvalue()
    f = ns.get(fname)
    if not callable(f):
        defs = [k for k, v in ns.items() if callable(v) and not k.startswith("_") and getattr(v, "__module__", None) == "your_code"]
        close = [d for d in defs if d.lower() == fname.lower()]
        if close:
            res["error"] = "You called your function " + close[0] + " but it needs to be called " + fname + ". Capitals matter in Python."
        elif defs:
            res["error"] = "I couldn't find a function called " + fname + ". I found: " + ", ".join(defs) + ". Check the name after def."
        else:
            res["error"] = "I couldn't find a function called " + fname + ". Your code needs a line like: def " + fname + "(...):"
        return json.dumps(res)
    for t in tests:
        args = t["args"]
        exp = t["expected"]
        r = {"call": fname + "(" + ", ".join(repr(a) for a in args) + ")", "ok": False, "printed": "", "note": "", "error": False}
        out = io.StringIO()
        got = None
        err = None
        sys.settrace(_tracer())
        try:
            with contextlib.redirect_stdout(out):
                got = f(*copy.deepcopy(args))
        except BaseException as e:
            err = _fmt(e)
        finally:
            sys.settrace(None)
        printed = out.getvalue()
        r["printed"] = printed
        if err:
            r["error"] = True
        if mode == "print":
            r["expected"] = exp
            r["printed"] = ""
            if err:
                r["got"] = err
            else:
                r["got"] = printed if printed.strip() else "(nothing printed)"
                r["ok"] = _clean(printed) == _clean(exp)
                if not printed.strip() and got is not None:
                    r["note"] = "Your function returned something, but this question wants you to print each line."
        else:
            r["expected"] = repr(exp)
            if err:
                r["got"] = err
            else:
                r["got"] = repr(got)
                r["ok"] = _same(got, exp)
                if got is None and printed.strip():
                    r["note"] = "You printed the answer but returned nothing (None). Change print(...) to return ..."
                elif got is None:
                    r["note"] = "Your function didn't return anything. Add a return line at the end, after the loop (not inside it)."
                elif not r["ok"] and type(got) is not type(exp) and not (isinstance(got, (int, float)) and isinstance(exp, (int, float)) and not isinstance(got, bool) and not isinstance(exp, bool)):
                    r["note"] = "You returned a " + _kind(got) + " but the answer should be a " + _kind(exp) + "."
        res["results"].append(r)
        if err and err.startswith("Stopped:"):
            break
    return json.dumps(res)
`;
