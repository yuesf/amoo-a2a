var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/memory/memory.mjs
var memory_exports = {};
__export(memory_exports, {
  Assign: () => Assign,
  Clone: () => Clone,
  Create: () => Create,
  Discard: () => Discard,
  Metrics: () => Metrics,
  Update: () => Update
});

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/memory/metrics.mjs
var Metrics = {
  assign: 0,
  create: 0,
  clone: 0,
  discard: 0,
  update: 0
};

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/memory/assign.mjs
function Assign(left, right) {
  Metrics.assign += 1;
  return { ...left, ...right };
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/guard/guard.mjs
var guard_exports = {};
__export(guard_exports, {
  Entries: () => Entries,
  EntriesRegExp: () => EntriesRegExp,
  Every: () => Every,
  EveryAll: () => EveryAll,
  GraphemeCount: () => GraphemeCount2,
  HasPropertyKey: () => HasPropertyKey,
  IsArray: () => IsArray,
  IsAsyncIterator: () => IsAsyncIterator,
  IsBigInt: () => IsBigInt,
  IsBoolean: () => IsBoolean,
  IsClassInstance: () => IsClassInstance,
  IsConstructor: () => IsConstructor,
  IsDeepEqual: () => IsDeepEqual,
  IsEqual: () => IsEqual,
  IsFunction: () => IsFunction,
  IsGreaterEqualThan: () => IsGreaterEqualThan,
  IsGreaterThan: () => IsGreaterThan,
  IsInteger: () => IsInteger,
  IsIterator: () => IsIterator,
  IsLessEqualThan: () => IsLessEqualThan,
  IsLessThan: () => IsLessThan,
  IsMaxLength: () => IsMaxLength2,
  IsMinLength: () => IsMinLength2,
  IsMultipleOf: () => IsMultipleOf,
  IsNull: () => IsNull,
  IsNumber: () => IsNumber,
  IsObject: () => IsObject,
  IsObjectNotArray: () => IsObjectNotArray,
  IsString: () => IsString,
  IsSymbol: () => IsSymbol,
  IsUndefined: () => IsUndefined,
  IsUnsafePropertyKey: () => IsUnsafePropertyKey,
  IsValueLike: () => IsValueLike,
  Keys: () => Keys,
  Symbols: () => Symbols,
  TakeLeft: () => TakeLeft,
  Values: () => Values
});

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/guard/string.mjs
function IsBetween(value, min, max) {
  return value >= min && value <= max;
}
function IsRegionalIndicator(value) {
  return IsBetween(value, 127462, 127487);
}
function IsVariationSelector(value) {
  return IsBetween(value, 65024, 65039);
}
function IsCombiningMark(value) {
  return IsBetween(value, 768, 879) || IsBetween(value, 6832, 6911) || IsBetween(value, 7616, 7679) || IsBetween(value, 65056, 65071);
}
function CodePointLength(value) {
  return value > 65535 ? 2 : 1;
}
function ConsumeModifiers(value, index) {
  while (index < value.length) {
    const point = value.codePointAt(index);
    if (IsCombiningMark(point) || IsVariationSelector(point)) {
      index += CodePointLength(point);
    } else {
      break;
    }
  }
  return index;
}
function NextGraphemeClusterIndex(value, clusterStart) {
  const startCP = value.codePointAt(clusterStart);
  let clusterEnd = clusterStart + CodePointLength(startCP);
  clusterEnd = ConsumeModifiers(value, clusterEnd);
  while (clusterEnd < value.length - 1 && value[clusterEnd] === "\u200D") {
    const nextCP = value.codePointAt(clusterEnd + 1);
    clusterEnd += 1 + CodePointLength(nextCP);
    clusterEnd = ConsumeModifiers(value, clusterEnd);
  }
  if (IsRegionalIndicator(startCP) && clusterEnd < value.length && IsRegionalIndicator(value.codePointAt(clusterEnd))) {
    clusterEnd += CodePointLength(value.codePointAt(clusterEnd));
  }
  return clusterEnd;
}
function IsGraphemeCodePoint(value) {
  return IsBetween(value, 55296, 56319) || // High surrogate
  IsBetween(value, 768, 879) || // Combining diacritical marks
  value === 8205;
}
function GraphemeCount(value) {
  let count = 0;
  let index = 0;
  while (index < value.length) {
    index = NextGraphemeClusterIndex(value, index);
    count++;
  }
  return count;
}
function IsMinLength(value, minLength) {
  if (minLength === 0)
    return true;
  let count = 0;
  let index = 0;
  while (index < value.length) {
    index = NextGraphemeClusterIndex(value, index);
    count++;
    if (count >= minLength)
      return true;
  }
  return false;
}
function IsMaxLength(value, maxLength) {
  let count = 0;
  let index = 0;
  while (index < value.length) {
    index = NextGraphemeClusterIndex(value, index);
    count++;
    if (count > maxLength)
      return false;
  }
  return true;
}
function IsMinLengthFast(value, minLength) {
  if (minLength === 0)
    return true;
  let index = 0;
  while (index < value.length) {
    if (IsGraphemeCodePoint(value.charCodeAt(index))) {
      return IsMinLength(value, minLength);
    }
    index++;
    if (index >= minLength)
      return true;
  }
  return false;
}
function IsMaxLengthFast(value, maxLength) {
  let index = 0;
  while (index < value.length) {
    if (IsGraphemeCodePoint(value.charCodeAt(index))) {
      return IsMaxLength(value, maxLength);
    }
    index++;
    if (index > maxLength)
      return false;
  }
  return true;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/guard/guard.mjs
function IsArray(value) {
  return Array.isArray(value);
}
function IsAsyncIterator(value) {
  return IsObject(value) && Symbol.asyncIterator in value;
}
function IsBigInt(value) {
  return IsEqual(typeof value, "bigint");
}
function IsBoolean(value) {
  return IsEqual(typeof value, "boolean");
}
function IsConstructor(value) {
  if (IsUndefined(value) || !IsFunction(value))
    return false;
  const result = Function.prototype.toString.call(value);
  if (/^class\s/.test(result))
    return true;
  if (/\[native code\]/.test(result))
    return true;
  return false;
}
function IsFunction(value) {
  return IsEqual(typeof value, "function");
}
function IsInteger(value) {
  return Number.isInteger(value);
}
function IsIterator(value) {
  return IsObject(value) && Symbol.iterator in value;
}
function IsNull(value) {
  return IsEqual(value, null);
}
function IsNumber(value) {
  return Number.isFinite(value);
}
function IsObjectNotArray(value) {
  return IsObject(value) && !IsArray(value);
}
function IsObject(value) {
  return IsEqual(typeof value, "object") && !IsNull(value);
}
function IsString(value) {
  return IsEqual(typeof value, "string");
}
function IsSymbol(value) {
  return IsEqual(typeof value, "symbol");
}
function IsUndefined(value) {
  return IsEqual(value, void 0);
}
function IsEqual(left, right) {
  return left === right;
}
function IsGreaterThan(left, right) {
  return left > right;
}
function IsLessThan(left, right) {
  return left < right;
}
function IsLessEqualThan(left, right) {
  return left <= right;
}
function IsGreaterEqualThan(left, right) {
  return left >= right;
}
function IsMultipleOf(dividend, divisor) {
  if (IsBigInt(dividend) || IsBigInt(divisor)) {
    return BigInt(dividend) % BigInt(divisor) === 0n;
  }
  const tolerance = 1e-10;
  if (!IsNumber(dividend))
    return true;
  if (IsInteger(dividend) && 1 / divisor % 1 === 0)
    return true;
  const mod = dividend % divisor;
  return Math.min(Math.abs(mod), Math.abs(mod - divisor)) < tolerance;
}
function IsClassInstance(value) {
  if (!IsObject(value))
    return false;
  const proto = globalThis.Object.getPrototypeOf(value);
  if (IsNull(proto))
    return false;
  return IsEqual(typeof proto.constructor, "function") && !(IsEqual(proto.constructor, globalThis.Object) || IsEqual(proto.constructor.name, "Object"));
}
function IsValueLike(value) {
  return IsBigInt(value) || IsBoolean(value) || IsNull(value) || IsNumber(value) || IsString(value) || IsUndefined(value);
}
function GraphemeCount2(value) {
  return GraphemeCount(value);
}
function IsMaxLength2(value, length) {
  return IsMaxLengthFast(value, length);
}
function IsMinLength2(value, length) {
  return IsMinLengthFast(value, length);
}
function Every(value, offset, callback) {
  for (let index = offset; index < value.length; index++) {
    if (!callback(value[index], index))
      return false;
  }
  return true;
}
function EveryAll(value, offset, callback) {
  let result = true;
  for (let index = offset; index < value.length; index++) {
    if (!callback(value[index], index))
      result = false;
  }
  return result;
}
function TakeLeft(array, true_, false_) {
  return IsEqual(array.length, 0) ? false_() : true_(array[0], array.slice(1));
}
function IsUnsafePropertyKey(key) {
  return IsEqual(key, "__proto__") || IsEqual(key, "constructor") || IsEqual(key, "prototype");
}
function HasPropertyKey(value, key) {
  return IsUnsafePropertyKey(key) ? Object.prototype.hasOwnProperty.call(value, key) : key in value;
}
function EntriesRegExp(value) {
  return Keys(value).map((key) => [new RegExp(`^${key}$`), value[key]]);
}
function Entries(value) {
  return Object.entries(value);
}
function Keys(value) {
  return Object.getOwnPropertyNames(value);
}
function Symbols(value) {
  return Object.getOwnPropertySymbols(value);
}
function Values(value) {
  return Object.values(value);
}
function DeepEqualObject(left, right) {
  if (!IsObject(right))
    return false;
  const keys = Keys(left);
  return IsEqual(keys.length, Keys(right).length) && keys.every((key) => IsDeepEqual(left[key], right[key]));
}
function DeepEqualArray(left, right) {
  return IsArray(right) && IsEqual(left.length, right.length) && left.every((_, index) => IsDeepEqual(left[index], right[index]));
}
function IsDeepEqual(left, right) {
  return IsArray(left) ? DeepEqualArray(left, right) : IsObject(left) ? DeepEqualObject(left, right) : IsEqual(left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/guard/globals.mjs
var globals_exports = {};
__export(globals_exports, {
  IsBigInt64Array: () => IsBigInt64Array,
  IsBigUint64Array: () => IsBigUint64Array,
  IsBoolean: () => IsBoolean2,
  IsDate: () => IsDate,
  IsFloat32Array: () => IsFloat32Array,
  IsFloat64Array: () => IsFloat64Array,
  IsInt16Array: () => IsInt16Array,
  IsInt32Array: () => IsInt32Array,
  IsInt8Array: () => IsInt8Array,
  IsMap: () => IsMap,
  IsNumber: () => IsNumber2,
  IsRegExp: () => IsRegExp,
  IsSet: () => IsSet,
  IsString: () => IsString2,
  IsTypeArray: () => IsTypeArray,
  IsUint16Array: () => IsUint16Array,
  IsUint32Array: () => IsUint32Array,
  IsUint8Array: () => IsUint8Array,
  IsUint8ClampedArray: () => IsUint8ClampedArray
});
function IsBoolean2(value) {
  return value instanceof Boolean;
}
function IsNumber2(value) {
  return value instanceof Number;
}
function IsString2(value) {
  return value instanceof String;
}
function IsTypeArray(value) {
  return globalThis.ArrayBuffer.isView(value);
}
function IsInt8Array(value) {
  return value instanceof globalThis.Int8Array;
}
function IsUint8Array(value) {
  return value instanceof globalThis.Uint8Array;
}
function IsUint8ClampedArray(value) {
  return value instanceof globalThis.Uint8ClampedArray;
}
function IsInt16Array(value) {
  return value instanceof globalThis.Int16Array;
}
function IsUint16Array(value) {
  return value instanceof globalThis.Uint16Array;
}
function IsInt32Array(value) {
  return value instanceof globalThis.Int32Array;
}
function IsUint32Array(value) {
  return value instanceof globalThis.Uint32Array;
}
function IsFloat32Array(value) {
  return value instanceof globalThis.Float32Array;
}
function IsFloat64Array(value) {
  return value instanceof globalThis.Float64Array;
}
function IsBigInt64Array(value) {
  return value instanceof globalThis.BigInt64Array;
}
function IsBigUint64Array(value) {
  return value instanceof globalThis.BigUint64Array;
}
function IsRegExp(value) {
  return value instanceof globalThis.RegExp;
}
function IsDate(value) {
  return value instanceof globalThis.Date;
}
function IsSet(value) {
  return value instanceof globalThis.Set;
}
function IsMap(value) {
  return value instanceof globalThis.Map;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/memory/clone.mjs
function IsGuard(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~guard");
}
function FromGuard(value) {
  return value;
}
function FromArray(value) {
  return value.map((value2) => FromValue(value2));
}
function FromObject(value) {
  const result = {};
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const key of Object.keys(descriptors)) {
    const descriptor = descriptors[key];
    if (guard_exports.HasPropertyKey(descriptor, "value")) {
      Object.defineProperty(result, key, { ...descriptor, value: FromValue(descriptor.value) });
    }
  }
  return result;
}
function FromRegExp(value) {
  return new RegExp(value.source, value.flags);
}
function FromUnknown(value) {
  return value;
}
function FromValue(value) {
  return value instanceof RegExp ? FromRegExp(value) : IsGuard(value) ? FromGuard(value) : guard_exports.IsArray(value) ? FromArray(value) : guard_exports.IsObject(value) ? FromObject(value) : FromUnknown(value);
}
function Clone(value) {
  Metrics.clone += 1;
  return FromValue(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/settings/settings.mjs
var settings_exports = {};
__export(settings_exports, {
  Get: () => Get,
  Reset: () => Reset,
  Set: () => Set2
});
var settings = {
  immutableTypes: false,
  maxErrors: 8,
  useAcceleration: true,
  exactOptionalPropertyTypes: false,
  enumerableKind: false,
  correctiveParse: false
};
function Reset() {
  settings.immutableTypes = false;
  settings.maxErrors = 8;
  settings.useAcceleration = true;
  settings.exactOptionalPropertyTypes = false;
  settings.enumerableKind = false;
  settings.correctiveParse = false;
}
function Set2(options) {
  for (const key of guard_exports.Keys(options)) {
    const value = options[key];
    if (value !== void 0) {
      Object.defineProperty(settings, key, { value });
    }
  }
}
function Get() {
  return settings;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/memory/create.mjs
function MergeHidden(left, right) {
  for (const key of Object.keys(right)) {
    Object.defineProperty(left, key, {
      configurable: true,
      writable: true,
      enumerable: false,
      value: right[key]
    });
  }
  return left;
}
function Merge(left, right) {
  return { ...left, ...right };
}
function Create(hidden, enumerable, options = {}) {
  Metrics.create += 1;
  const settings2 = settings_exports.Get();
  const withOptions = Merge(enumerable, options);
  const withHidden = settings2.enumerableKind ? Merge(withOptions, hidden) : MergeHidden(withOptions, hidden);
  return settings2.immutableTypes ? Object.freeze(withHidden) : withHidden;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/memory/discard.mjs
function Discard(value, propertyKeys) {
  Metrics.discard += 1;
  const result = {};
  const descriptors = Object.getOwnPropertyDescriptors(Clone(value));
  const keysToDiscard = new Set(propertyKeys);
  for (const key of Object.keys(descriptors)) {
    if (keysToDiscard.has(key))
      continue;
    Object.defineProperty(result, key, descriptors[key]);
  }
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/memory/update.mjs
function Update(current, hidden, enumerable) {
  Metrics.update += 1;
  const settings2 = settings_exports.Get();
  const result = Clone(current);
  for (const key of Object.keys(hidden)) {
    Object.defineProperty(result, key, {
      configurable: true,
      writable: true,
      enumerable: settings2.enumerableKind,
      value: hidden[key]
    });
  }
  for (const key of Object.keys(enumerable)) {
    Object.defineProperty(result, key, {
      configurable: true,
      enumerable: true,
      writable: true,
      value: enumerable[key]
    });
  }
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/schema.mjs
function IsKind(value, kind) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.IsEqual(value["~kind"], kind);
}
function IsSchema(value) {
  return guard_exports.IsObject(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/_optional.mjs
function OptionalAddAction(type) {
  return memory_exports.Create({ ["~kind"]: "OptionalAddAction" }, { type }, {});
}
function IsOptionalAddAction(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.HasPropertyKey(value, "type") && guard_exports.IsEqual(value["~kind"], "OptionalAddAction") && IsSchema(value.type);
}
function OptionalRemoveAction(type) {
  return memory_exports.Create({ ["~kind"]: "OptionalRemoveAction" }, { type }, {});
}
function IsOptionalRemoveAction(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.HasPropertyKey(value, "type") && guard_exports.IsEqual(value["~kind"], "OptionalRemoveAction") && IsSchema(value.type);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/_readonly.mjs
function ReadonlyAddAction(type) {
  return memory_exports.Create({ ["~kind"]: "ReadonlyAddAction" }, { type }, {});
}
function IsReadonlyAddAction(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.HasPropertyKey(value, "type") && guard_exports.IsEqual(value["~kind"], "ReadonlyAddAction") && IsSchema(value.type);
}
function ReadonlyRemoveAction(type) {
  return memory_exports.Create({ ["~kind"]: "ReadonlyRemoveAction" }, { type }, {});
}
function IsReadonlyRemoveAction(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.HasPropertyKey(value, "type") && guard_exports.IsEqual(value["~kind"], "ReadonlyRemoveAction") && IsSchema(value.type);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/deferred.mjs
function Deferred(action, parameters, options) {
  return memory_exports.Create({ "~kind": "Deferred" }, { action, parameters, options }, {});
}
function IsDeferred(value) {
  return IsKind(value, "Deferred");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/promise.mjs
function _Promise_(item, options) {
  return memory_exports.Create({ ["~kind"]: "Promise" }, { type: "promise", item }, options);
}
function IsPromise(value) {
  return IsKind(value, "Promise");
}
function PromiseOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "item"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/_immutable.mjs
function ImmutableAdd(type) {
  return memory_exports.Update(type, { "~immutable": true }, {});
}
function Immutable(type) {
  return ImmutableAdd(type);
}
function IsImmutable(value) {
  return IsSchema(value) && guard_exports.HasPropertyKey(value, "~immutable");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/_optional.mjs
function OptionalRemove(type) {
  const result = memory_exports.Discard(type, ["~optional"]);
  return result;
}
function OptionalAdd(type) {
  return memory_exports.Update(type, { "~optional": true }, {});
}
function Optional(type) {
  return OptionalAdd(type);
}
function IsOptional(value) {
  return IsSchema(value) && guard_exports.HasPropertyKey(value, "~optional");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/_readonly.mjs
function ReadonlyRemove(type) {
  return memory_exports.Discard(type, ["~readonly"]);
}
function ReadonlyAdd(type) {
  return memory_exports.Update(type, { "~readonly": true }, {});
}
function Readonly(type) {
  return ReadonlyAdd(type);
}
function IsReadonly(value) {
  return IsSchema(value) && guard_exports.HasPropertyKey(value, "~readonly");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/base.mjs
function BaseProperty(value) {
  return {
    enumerable: settings_exports.Get().enumerableKind,
    writable: false,
    configurable: false,
    value
  };
}
var Base = class {
  constructor() {
    globalThis.Object.defineProperty(this, "~kind", BaseProperty("Base"));
    globalThis.Object.defineProperty(this, "~guard", BaseProperty({
      check: (value) => this.Check(value),
      errors: (value) => this.Errors(value)
    }));
  }
  /** Checks a value or returns false if invalid */
  Check(_value) {
    return true;
  }
  /** Returns errors for a value. Return an empty array if valid.  */
  Errors(_value) {
    return [];
  }
  /** Converts a value into this type */
  Convert(value) {
    return value;
  }
  /** Cleans a value according to this type */
  Clean(value) {
    return value;
  }
  /** Returns a default value for this type */
  Default(value) {
    return value;
  }
  /** Creates a new instance of this type */
  Create() {
    throw new Error("Create not implemented");
  }
  /** Clones this type  */
  Clone() {
    throw Error("Clone not implemented");
  }
};
function IsBase(value) {
  return IsKind(value, "Base");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/array.mjs
function _Array_(items, options) {
  return memory_exports.Create({ "~kind": "Array" }, { type: "array", items }, options);
}
function IsArray2(value) {
  return IsKind(value, "Array");
}
function ArrayOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "items"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/async_iterator.mjs
function AsyncIterator(iteratorItems, options) {
  return memory_exports.Create({ "~kind": "AsyncIterator" }, { type: "asyncIterator", iteratorItems }, options);
}
function IsAsyncIterator2(value) {
  return IsKind(value, "AsyncIterator");
}
function AsyncIteratorOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "iteratorItems"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/constructor.mjs
function Constructor(parameters, instanceType, options = {}) {
  return memory_exports.Create({ "~kind": "Constructor" }, { type: "constructor", parameters, instanceType }, options);
}
function IsConstructor2(value) {
  return IsKind(value, "Constructor");
}
function ConstructorOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "parameters", "instanceType"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/function.mjs
function _Function_(parameters, returnType, options = {}) {
  return memory_exports.Create({ ["~kind"]: "Function" }, { type: "function", parameters, returnType }, options);
}
function IsFunction2(value) {
  return IsKind(value, "Function");
}
function FunctionOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "parameters", "returnType"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/ref.mjs
function Ref(ref, options) {
  return memory_exports.Create({ ["~kind"]: "Ref" }, { $ref: ref }, options);
}
function IsRef(value) {
  return IsKind(value, "Ref");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/generic.mjs
function Generic(parameters, expression) {
  return memory_exports.Create({ "~kind": "Generic" }, { type: "generic", parameters, expression });
}
function IsGeneric(value) {
  return IsKind(value, "Generic");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/any.mjs
function Any(options) {
  return memory_exports.Create({ ["~kind"]: "Any" }, {}, options);
}
function IsAny(value) {
  return IsKind(value, "Any");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/never.mjs
var NeverPattern = "(?!)";
function Never(options) {
  return memory_exports.Create({ "~kind": "Never" }, { not: {} }, options);
}
function IsNever(value) {
  return IsKind(value, "Never");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/properties.mjs
function RequiredArray(properties) {
  return guard_exports.Keys(properties).filter((key) => !IsOptional(properties[key]));
}
function PropertyKeys(properties) {
  return guard_exports.Keys(properties);
}
function PropertyValues(properties) {
  return guard_exports.Values(properties);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/object.mjs
function _Object_(properties, options = {}) {
  const requiredKeys = RequiredArray(properties);
  const required = requiredKeys.length > 0 ? { required: requiredKeys } : {};
  return memory_exports.Create({ "~kind": "Object" }, { type: "object", ...required, properties }, options);
}
function IsObject2(value) {
  return IsKind(value, "Object");
}
function ObjectOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "properties", "required"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/union.mjs
function Union(anyOf, options = {}) {
  return memory_exports.Create({ "~kind": "Union" }, { anyOf }, options);
}
function IsUnion(value) {
  return IsKind(value, "Union");
}
function UnionOptions(type) {
  return memory_exports.Discard(type, ["~kind", "anyOf"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/unknown.mjs
function Unknown(options) {
  return memory_exports.Create({ ["~kind"]: "Unknown" }, {}, options);
}
function IsUnknown(value) {
  return IsKind(value, "Unknown");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/cyclic.mjs
function Cyclic($defs, $ref, options) {
  const defs = guard_exports.Keys($defs).reduce((result, key) => {
    return { ...result, [key]: memory_exports.Update($defs[key], {}, { $id: key }) };
  }, {});
  return memory_exports.Create({ ["~kind"]: "Cyclic" }, { $defs: defs, $ref }, options);
}
function IsCyclic(value) {
  return IsKind(value, "Cyclic");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/unsafe.mjs
function Unsafe(schema) {
  return memory_exports.Update(schema, { ["~unsafe"]: null }, {});
}
function IsUnsafe(value) {
  return guard_exports.IsObjectNotArray(value) && guard_exports.HasPropertyKey(value, "~unsafe") && guard_exports.IsNull(value["~unsafe"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/arguments/arguments.mjs
var arguments_exports = {};
__export(arguments_exports, {
  Match: () => Match
});
function Match(args, match) {
  return match[args.length]?.(...args) ?? (() => {
    throw Error("Invalid Arguments");
  })();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/infer.mjs
function Infer(...args) {
  const [name, extends_] = arguments_exports.Match(args, {
    2: (name2, extends_2) => [name2, extends_2, extends_2],
    1: (name2) => [name2, Unknown(), Unknown()]
  });
  return memory_exports.Create({ ["~kind"]: "Infer" }, { type: "infer", name, extends: extends_ }, {});
}
function IsInfer(value) {
  return IsKind(value, "Infer");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/enum/typescript_enum_to_enum_values.mjs
function IsTypeScriptEnumLike(value) {
  return guard_exports.IsObjectNotArray(value);
}
function TypeScriptEnumToEnumValues(type) {
  const keys = guard_exports.Keys(type).filter((key) => isNaN(key));
  return keys.reduce((result, key) => [...result, type[key]], []);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/enum.mjs
function Enum(value, options) {
  const values = IsTypeScriptEnumLike(value) ? TypeScriptEnumToEnumValues(value) : value;
  return memory_exports.Create({ "~kind": "Enum" }, { enum: values }, options);
}
function IsEnum(value) {
  return IsKind(value, "Enum");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/intersect.mjs
function Intersect(types, options = {}) {
  return memory_exports.Create({ "~kind": "Intersect" }, { allOf: types }, options);
}
function IsIntersect(value) {
  return IsKind(value, "Intersect");
}
function IntersectOptions(type) {
  return memory_exports.Discard(type, ["~kind", "allOf"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/hashing/hash.mjs
var hash_exports = {};
__export(hash_exports, {
  Hash: () => Hash,
  HashCode: () => HashCode
});

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/unreachable/unreachable.mjs
function Unreachable() {
  throw new Error("Unreachable");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/hashing/hash.mjs
function InstanceKeys(value) {
  const propertyKeys = /* @__PURE__ */ new Set();
  let current = value;
  while (current && current !== Object.prototype) {
    for (const key of Reflect.ownKeys(current)) {
      if (key !== "constructor" && typeof key !== "symbol")
        propertyKeys.add(key);
    }
    current = Object.getPrototypeOf(current);
  }
  return [...propertyKeys];
}
function IsIEEE754(value) {
  return typeof value === "number";
}
var ByteMarker;
(function(ByteMarker2) {
  ByteMarker2[ByteMarker2["Array"] = 0] = "Array";
  ByteMarker2[ByteMarker2["BigInt"] = 1] = "BigInt";
  ByteMarker2[ByteMarker2["Boolean"] = 2] = "Boolean";
  ByteMarker2[ByteMarker2["Date"] = 3] = "Date";
  ByteMarker2[ByteMarker2["Constructor"] = 4] = "Constructor";
  ByteMarker2[ByteMarker2["Function"] = 5] = "Function";
  ByteMarker2[ByteMarker2["Null"] = 6] = "Null";
  ByteMarker2[ByteMarker2["Number"] = 7] = "Number";
  ByteMarker2[ByteMarker2["Object"] = 8] = "Object";
  ByteMarker2[ByteMarker2["RegExp"] = 9] = "RegExp";
  ByteMarker2[ByteMarker2["String"] = 10] = "String";
  ByteMarker2[ByteMarker2["Symbol"] = 11] = "Symbol";
  ByteMarker2[ByteMarker2["TypeArray"] = 12] = "TypeArray";
  ByteMarker2[ByteMarker2["Undefined"] = 13] = "Undefined";
})(ByteMarker || (ByteMarker = {}));
var Accumulator = BigInt("14695981039346656037");
var [Prime, Size] = [BigInt("1099511628211"), BigInt(
  "18446744073709551616"
  /* 2 ^ 64 */
)];
var Bytes = Array.from({ length: 256 }).map((_, i) => BigInt(i));
var F64 = new Float64Array(1);
var F64In = new DataView(F64.buffer);
var F64Out = new Uint8Array(F64.buffer);
function FNV1A64_OP(byte) {
  Accumulator = Accumulator ^ Bytes[byte];
  Accumulator = Accumulator * Prime % Size;
}
function FromArray2(value) {
  FNV1A64_OP(ByteMarker.Array);
  for (const item of value) {
    FromValue2(item);
  }
}
function FromBigInt(value) {
  FNV1A64_OP(ByteMarker.BigInt);
  F64In.setBigInt64(0, value);
  for (const byte of F64Out) {
    FNV1A64_OP(byte);
  }
}
function FromBoolean(value) {
  FNV1A64_OP(ByteMarker.Boolean);
  FNV1A64_OP(value ? 1 : 0);
}
function FromConstructor(value) {
  FNV1A64_OP(ByteMarker.Constructor);
  FromValue2(value.toString());
}
function FromDate(value) {
  FNV1A64_OP(ByteMarker.Date);
  FromValue2(value.getTime());
}
function FromFunction(value) {
  FNV1A64_OP(ByteMarker.Function);
  FromValue2(value.toString());
}
function FromNull(_value) {
  FNV1A64_OP(ByteMarker.Null);
}
function FromNumber(value) {
  FNV1A64_OP(ByteMarker.Number);
  F64In.setFloat64(
    0,
    value,
    true
    /* little-endian */
  );
  for (const byte of F64Out) {
    FNV1A64_OP(byte);
  }
}
function FromObject2(value) {
  FNV1A64_OP(ByteMarker.Object);
  for (const key of InstanceKeys(value).sort()) {
    FromValue2(key);
    FromValue2(value[key]);
  }
}
function FromRegExp2(value) {
  FNV1A64_OP(ByteMarker.RegExp);
  FromString(value.toString());
}
var encoder = new TextEncoder();
function FromString(value) {
  FNV1A64_OP(ByteMarker.String);
  for (const byte of encoder.encode(value)) {
    FNV1A64_OP(byte);
  }
}
function FromSymbol(value) {
  FNV1A64_OP(ByteMarker.Symbol);
  FromValue2(value.toString());
}
function FromTypeArray(value) {
  FNV1A64_OP(ByteMarker.TypeArray);
  const buffer = new Uint8Array(value.buffer);
  for (let i = 0; i < buffer.length; i++) {
    FNV1A64_OP(buffer[i]);
  }
}
function FromUndefined(_value) {
  return FNV1A64_OP(ByteMarker.Undefined);
}
function FromValue2(value) {
  return globals_exports.IsTypeArray(value) ? FromTypeArray(value) : globals_exports.IsDate(value) ? FromDate(value) : globals_exports.IsRegExp(value) ? FromRegExp2(value) : globals_exports.IsBoolean(value) ? FromBoolean(value.valueOf()) : globals_exports.IsString(value) ? FromString(value.valueOf()) : globals_exports.IsNumber(value) ? FromNumber(value.valueOf()) : IsIEEE754(value) ? FromNumber(value) : guard_exports.IsArray(value) ? FromArray2(value) : guard_exports.IsBoolean(value) ? FromBoolean(value) : guard_exports.IsBigInt(value) ? FromBigInt(value) : guard_exports.IsConstructor(value) ? FromConstructor(value) : guard_exports.IsNull(value) ? FromNull(value) : guard_exports.IsObject(value) ? FromObject2(value) : guard_exports.IsString(value) ? FromString(value) : guard_exports.IsSymbol(value) ? FromSymbol(value) : guard_exports.IsUndefined(value) ? FromUndefined(value) : guard_exports.IsFunction(value) ? FromFunction(value) : Unreachable();
}
function HashCode(value) {
  Accumulator = BigInt("14695981039346656037");
  FromValue2(value);
  return Accumulator;
}
function Hash(value) {
  return HashCode(value).toString(16).padStart(16, "0");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/locale/en_US.mjs
function en_US(error) {
  switch (error.keyword) {
    case "additionalProperties":
      return "must not have additional properties";
    case "anyOf":
      return "must match a schema in anyOf";
    case "boolean":
      return "schema is false";
    case "const":
      return "must be equal to constant";
    case "contains":
      return "must contain at least 1 valid item";
    case "dependencies":
      return `must have properties ${error.params.dependencies.join(", ")} when property ${error.params.property} is present`;
    case "dependentRequired":
      return `must have properties ${error.params.dependencies.join(", ")} when property ${error.params.property} is present`;
    case "enum":
      return "must be equal to one of the allowed values";
    case "exclusiveMaximum":
      return `must be ${error.params.comparison} ${error.params.limit}`;
    case "exclusiveMinimum":
      return `must be ${error.params.comparison} ${error.params.limit}`;
    case "format":
      return `must match format "${error.params.format}"`;
    case "if":
      return `must match "${error.params.failingKeyword}" schema`;
    case "maxItems":
      return `must not have more than ${error.params.limit} items`;
    case "maxLength":
      return `must not have more than ${error.params.limit} characters`;
    case "maxProperties":
      return `must not have more than ${error.params.limit} properties`;
    case "maximum":
      return `must be ${error.params.comparison} ${error.params.limit}`;
    case "minItems":
      return `must not have fewer than ${error.params.limit} items`;
    case "minLength":
      return `must not have fewer than ${error.params.limit} characters`;
    case "minProperties":
      return `must not have fewer than ${error.params.limit} properties`;
    case "minimum":
      return `must be ${error.params.comparison} ${error.params.limit}`;
    case "multipleOf":
      return `must be multiple of ${error.params.multipleOf}`;
    case "not":
      return "must not be valid";
    case "oneOf":
      return "must match exactly one schema in oneOf";
    case "pattern":
      return `must match pattern "${error.params.pattern}"`;
    case "propertyNames":
      return `property names ${error.params.propertyNames.join(", ")} are invalid`;
    case "required":
      return `must have required properties ${error.params.requiredProperties.join(", ")}`;
    case "type":
      return typeof error.params.type === "string" ? `must be ${error.params.type}` : `must be either ${error.params.type.join(" or ")}`;
    case "unevaluatedItems":
      return "must not have unevaluated items";
    case "unevaluatedProperties":
      return "must not have unevaluated properties";
    case "uniqueItems":
      return `must not have duplicate items`;
    case "~guard":
      return `must match check function`;
    case "~refine":
      return error.params.message;
    // deno-coverage-ignore - unreachable
    default:
      return "an unknown validation error occurred";
  }
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/system/locale/_config.mjs
var locale = en_US;
function Get2() {
  return locale;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/_codec.mjs
var EncodeBuilder = class {
  constructor(type, decode) {
    this.type = type;
    this.decode = decode;
  }
  Encode(callback) {
    const type = this.type;
    const decode = IsCodec(type) ? (value) => this.decode(type["~codec"].decode(value)) : this.decode;
    const encode = IsCodec(type) ? (value) => type["~codec"].encode(callback(value)) : callback;
    const codec = { decode, encode };
    return memory_exports.Update(this.type, { "~codec": codec }, {});
  }
};
var DecodeBuilder = class {
  constructor(type) {
    this.type = type;
  }
  Decode(callback) {
    return new EncodeBuilder(this.type, callback);
  }
};
function Codec(type) {
  return new DecodeBuilder(type);
}
function Decode(type, callback) {
  return Codec(type).Decode(callback).Encode(() => {
    throw Error("Encode not implemented");
  });
}
function Encode(type, callback) {
  return Codec(type).Decode(() => {
    throw Error("Decode not implemented");
  }).Encode(callback);
}
function IsCodec(value) {
  return IsSchema(value) && guard_exports.HasPropertyKey(value, "~codec") && guard_exports.IsObject(value["~codec"]) && guard_exports.HasPropertyKey(value["~codec"], "encode") && guard_exports.HasPropertyKey(value["~codec"], "decode");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/_refine.mjs
function RefineAdd(type, refinement) {
  const refinements = IsRefine(type) ? [...type["~refine"], refinement] : [refinement];
  return memory_exports.Update(type, { "~refine": refinements }, {});
}
function Refine(...args) {
  const [type, check2, error_or_message] = arguments_exports.Match(args, {
    3: (type2, check3, error2) => [type2, check3, error2],
    2: (type2, check3) => [type2, check3, () => "Refine Error"]
  });
  const error = guard_exports.IsString(error_or_message) ? () => error_or_message : error_or_message;
  return RefineAdd(type, { check: check2, error });
}
function IsRefinement(value) {
  return guard_exports.IsObjectNotArray(value) && guard_exports.HasPropertyKey(value, "check") && guard_exports.HasPropertyKey(value, "error") && guard_exports.IsFunction(value.check) && guard_exports.IsFunction(value.error);
}
function IsRefine(value) {
  return IsSchema(value) && guard_exports.HasPropertyKey(value, "~refine") && guard_exports.IsArray(value["~refine"]) && guard_exports.Every(value["~refine"], 0, (value2) => IsRefinement(value2));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/bigint.mjs
var BigIntPattern = "-?(?:0|[1-9][0-9]*)n";
function BigInt2(options) {
  return memory_exports.Create({ "~kind": "BigInt" }, { type: "bigint" }, options);
}
function IsBigInt2(value) {
  return IsKind(value, "BigInt");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/boolean.mjs
function Boolean2(options) {
  return memory_exports.Create({ "~kind": "Boolean" }, { type: "boolean" }, options);
}
function IsBoolean3(value) {
  return IsKind(value, "Boolean");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/identifier.mjs
function Identifier(name) {
  return memory_exports.Create({ "~kind": "Identifier" }, { name });
}
function IsIdentifier(value) {
  return IsKind(value, "Identifier");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/integer.mjs
var IntegerPattern = "-?(?:0|[1-9][0-9]*)";
function Integer(options) {
  return memory_exports.Create({ "~kind": "Integer" }, { type: "integer" }, options);
}
function IsInteger2(value) {
  return IsKind(value, "Integer");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/iterator.mjs
function Iterator(iteratorItems, options) {
  return memory_exports.Create({ "~kind": "Iterator" }, { type: "iterator", iteratorItems }, options);
}
function IsIterator2(value) {
  return IsKind(value, "Iterator");
}
function IteratorOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "iteratorItems"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/literal.mjs
var InvalidLiteralValue = class extends Error {
  constructor(value) {
    super(`Invalid Literal value`);
    Object.defineProperty(this, "cause", {
      value: { value },
      writable: false,
      configurable: false,
      enumerable: false
    });
  }
};
function LiteralTypeName(value) {
  return guard_exports.IsBigInt(value) ? "bigint" : guard_exports.IsBoolean(value) ? "boolean" : guard_exports.IsNumber(value) ? "number" : guard_exports.IsString(value) ? "string" : (() => {
    throw new InvalidLiteralValue(value);
  })();
}
function Literal(value, options) {
  return memory_exports.Create({ "~kind": "Literal" }, { type: LiteralTypeName(value), const: value }, options);
}
function IsLiteralValue(value) {
  return guard_exports.IsBigInt(value) || guard_exports.IsBoolean(value) || guard_exports.IsNumber(value) || guard_exports.IsString(value);
}
function IsLiteralBigInt(value) {
  return IsLiteral(value) && guard_exports.IsBigInt(value.const);
}
function IsLiteralBoolean(value) {
  return IsLiteral(value) && guard_exports.IsBoolean(value.const);
}
function IsLiteralNumber(value) {
  return IsLiteral(value) && guard_exports.IsNumber(value.const);
}
function IsLiteralString(value) {
  return IsLiteral(value) && guard_exports.IsString(value.const);
}
function IsLiteral(value) {
  return IsKind(value, "Literal");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/null.mjs
function Null(options) {
  return memory_exports.Create({ "~kind": "Null" }, { type: "null" }, options);
}
function IsNull2(value) {
  return IsKind(value, "Null");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/number.mjs
var NumberPattern = "-?(?:0|[1-9][0-9]*)(?:.[0-9]+)?";
function Number2(options) {
  return memory_exports.Create({ "~kind": "Number" }, { type: "number" }, options);
}
function IsNumber3(value) {
  return IsKind(value, "Number");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/symbol.mjs
function Symbol2(options) {
  return memory_exports.Create({ "~kind": "Symbol" }, { type: "symbol" }, options);
}
function IsSymbol2(value) {
  return IsKind(value, "Symbol");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/parameter.mjs
function Parameter(...args) {
  const [name, extends_, equals] = arguments_exports.Match(args, {
    3: (name2, extends_2, equals2) => [name2, extends_2, equals2],
    2: (name2, extends_2) => [name2, extends_2, extends_2],
    1: (name2) => [name2, Unknown(), Unknown()]
  });
  return memory_exports.Create({ "~kind": "Parameter" }, { name, extends: extends_, equals }, {});
}
function IsParameter(value) {
  return IsKind(value, "Parameter");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/string.mjs
var StringPattern = ".*";
function String2(options) {
  return memory_exports.Create({ "~kind": "String" }, { type: "string" }, options);
}
function IsString3(value) {
  return IsKind(value, "String");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/patterns/pattern.mjs
function ParsePatternIntoTypes(pattern) {
  const parsed = Pattern(pattern);
  const result = guard_exports.IsEqual(parsed.length, 2) ? parsed[0] : [];
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/template_literal/is_finite.mjs
function FromLiteral(_value) {
  return true;
}
function FromTypesReduce(types) {
  return guard_exports.TakeLeft(types, (left, right) => FromType(left) ? FromTypesReduce(right) : false, () => true);
}
function FromTypes(types) {
  const result = guard_exports.IsEqual(types.length, 0) ? false : FromTypesReduce(types);
  return result;
}
function FromType(type) {
  return IsUnion(type) ? FromTypes(type.anyOf) : IsLiteral(type) ? FromLiteral(type.const) : false;
}
function IsTemplateLiteralFinite(types) {
  const result = FromTypes(types);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/template_literal/create.mjs
function TemplateLiteralCreate(pattern) {
  return memory_exports.Create({ ["~kind"]: "TemplateLiteral" }, { type: "string", pattern }, {});
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/template_literal/decode.mjs
function FromLiteralPush(variants, value, result = []) {
  return guard_exports.TakeLeft(variants, (left, right) => FromLiteralPush(right, value, [...result, `${left}${value}`]), () => result);
}
function FromLiteral2(variants, value) {
  return guard_exports.IsEqual(variants.length, 0) ? [`${value}`] : FromLiteralPush(variants, value);
}
function FromUnion(variants, types, result = []) {
  return guard_exports.TakeLeft(types, (left, right) => FromUnion(variants, right, [...result, ...FromType2(variants, left)]), () => result);
}
function FromType2(variants, type) {
  const result = IsUnion(type) ? FromUnion(variants, type.anyOf) : IsLiteral(type) ? FromLiteral2(variants, type.const) : Unreachable();
  return result;
}
function DecodeFromSpan(variants, types) {
  return guard_exports.TakeLeft(types, (left, right) => DecodeFromSpan(FromType2(variants, left), right), () => variants);
}
function VariantsToLiterals(variants) {
  return variants.map((variant) => Literal(variant));
}
function DecodeTypesAsUnion(types) {
  const variants = DecodeFromSpan([], types);
  const literals = VariantsToLiterals(variants);
  const result = Union(literals);
  return result;
}
function DecodeTypes(types) {
  return guard_exports.IsEqual(types.length, 0) ? Unreachable() : (
    // Literal('') :
    guard_exports.IsEqual(types.length, 1) && IsLiteral(types[0]) ? types[0] : DecodeTypesAsUnion(types)
  );
}
function TemplateLiteralDecodeUnsafe(pattern) {
  const types = ParsePatternIntoTypes(pattern);
  const result = guard_exports.IsEqual(types.length, 0) ? String2() : IsTemplateLiteralFinite(types) ? DecodeTypes(types) : TemplateLiteralCreate(pattern);
  return result;
}
function TemplateLiteralDecode(pattern) {
  const decoded = TemplateLiteralDecodeUnsafe(pattern);
  const result = IsTemplateLiteral(decoded) ? String2() : decoded;
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/record_create.mjs
function CreateRecord(key, value) {
  const type = "object";
  const patternProperties = { [key]: value };
  return memory_exports.Create({ ["~kind"]: "Record" }, { type, patternProperties });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_any.mjs
function FromAnyKey(value) {
  return CreateRecord(StringKey, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_boolean.mjs
function FromBooleanKey(value) {
  return _Object_({ true: value, false: value });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/enum/enum_to_union.mjs
function FromEnumValue(value) {
  return guard_exports.IsString(value) || guard_exports.IsNumber(value) ? Literal(value) : guard_exports.IsNull(value) ? Null() : Never();
}
function EnumValuesToVariants(values) {
  const result = values.map((value) => FromEnumValue(value));
  return result;
}
function EnumValuesToUnion(values) {
  const variants = EnumValuesToVariants(values);
  const result = Union(variants);
  return result;
}
function EnumToUnion(type) {
  const result = EnumValuesToUnion(type.enum);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_enum.mjs
function FromEnumKey(values, value) {
  const unionKey = EnumValuesToUnion(values);
  const result = FromKey(unionKey, value);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_integer.mjs
function FromIntegerKey(_key, value) {
  const result = CreateRecord(IntegerKey, value);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/tuple.mjs
function Tuple(types, options = {}) {
  const [items, minItems, additionalItems] = [types, types.length, false];
  return memory_exports.Create({ ["~kind"]: "Tuple" }, { type: "array", additionalItems, items, minItems }, options);
}
function IsTuple(value) {
  return IsKind(value, "Tuple");
}
function TupleOptions(type) {
  return memory_exports.Discard(type, ["~kind", "type", "items", "minItems", "additionalItems"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/tuple/to_object.mjs
function TupleElementsToProperties(types) {
  const result = types.reduceRight((result2, right, index) => {
    return { [index]: right, ...result2 };
  }, {});
  return result;
}
function TupleToObject(type) {
  const properties = TupleElementsToProperties(type.items);
  const result = _Object_(properties);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/composite.mjs
function IsReadonlyProperty(left, right) {
  return IsReadonly(left) ? IsReadonly(right) ? true : false : false;
}
function IsOptionalProperty(left, right) {
  return IsOptional(left) ? IsOptional(right) ? true : false : false;
}
function CompositeProperty(left, right) {
  const isReadonly = IsReadonlyProperty(left, right);
  const isOptional = IsOptionalProperty(left, right);
  const evaluated = EvaluateIntersect([left, right]);
  const property = ReadonlyRemove(OptionalRemove(evaluated));
  return isReadonly && isOptional ? ReadonlyAdd(OptionalAdd(property)) : isReadonly && !isOptional ? ReadonlyAdd(property) : !isReadonly && isOptional ? OptionalAdd(property) : property;
}
function CompositePropertyKey(left, right, key) {
  return key in left ? key in right ? CompositeProperty(left[key], right[key]) : left[key] : key in right ? right[key] : Never();
}
function CompositeProperties(left, right) {
  const keys = /* @__PURE__ */ new Set([...guard_exports.Keys(right), ...guard_exports.Keys(left)]);
  return [...keys].reduce((result, key) => {
    return { ...result, [key]: CompositePropertyKey(left, right, key) };
  }, {});
}
function GetProperties(type) {
  const result = IsObject2(type) ? type.properties : IsTuple(type) ? TupleElementsToProperties(type.items) : Unreachable();
  return result;
}
function Composite(left, right) {
  const leftProperties = GetProperties(left);
  const rightProperties = GetProperties(right);
  const properties = CompositeProperties(leftProperties, rightProperties);
  return _Object_(properties);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/narrow.mjs
function Narrow(left, right) {
  const result = Compare(left, right);
  return guard_exports.IsEqual(result, ResultLeftInside) ? left : guard_exports.IsEqual(result, ResultRightInside) ? right : guard_exports.IsEqual(result, ResultEqual) ? right : Never();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/distribute.mjs
function IsObjectLike(type) {
  return IsObject2(type) || IsTuple(type);
}
function IsUnionOperand(left, right) {
  const isUnionLeft = IsUnion(left);
  const isUnionRight = IsUnion(right);
  const result = isUnionLeft || isUnionRight;
  return result;
}
function DistributeOperation(left, right) {
  const evaluatedLeft = EvaluateType(left);
  const evaluatedRight = EvaluateType(right);
  const isUnionOperand = IsUnionOperand(evaluatedLeft, evaluatedRight);
  const isObjectLeft = IsObjectLike(evaluatedLeft);
  const IsObjectRight = IsObjectLike(evaluatedRight);
  const result = isUnionOperand ? EvaluateIntersect([evaluatedLeft, evaluatedRight]) : isObjectLeft && IsObjectRight ? Composite(evaluatedLeft, evaluatedRight) : isObjectLeft && !IsObjectRight ? evaluatedLeft : !isObjectLeft && IsObjectRight ? evaluatedRight : Narrow(evaluatedLeft, evaluatedRight);
  return result;
}
function DistributeType(type, types, result = []) {
  return guard_exports.TakeLeft(types, (left, right) => DistributeType(type, right, [...result, DistributeOperation(type, left)]), () => guard_exports.IsEqual(result.length, 0) ? [type] : result);
}
function DistributeUnion(types, distribution, result = []) {
  return guard_exports.TakeLeft(types, (left, right) => DistributeUnion(right, distribution, [...result, ...Distribute([left], distribution)]), () => result);
}
function Distribute(types, result = []) {
  return guard_exports.TakeLeft(types, (left, right) => IsUnion(left) ? Distribute(right, DistributeUnion(left.anyOf, result)) : Distribute(right, DistributeType(left, result)), () => result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/evaluate.mjs
function EvaluateIntersect(types) {
  const distribution = Distribute(types);
  const result = Broaden(distribution);
  return result;
}
function EvaluateUnion(types) {
  const result = Broaden(types);
  return result;
}
function EvaluateType(type) {
  return IsIntersect(type) ? EvaluateIntersect(type.allOf) : IsUnion(type) ? EvaluateUnion(type.anyOf) : type;
}
function EvaluateUnionFast(types) {
  const result = guard_exports.IsEqual(types.length, 1) ? types[0] : guard_exports.IsEqual(types.length, 0) ? Never() : Union(types);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_intersect.mjs
function FromIntersectKey(types, value) {
  const evaluatedKey = EvaluateIntersect(types);
  const result = FromKey(evaluatedKey, value);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_literal.mjs
function FromLiteralKey(key, value) {
  return guard_exports.IsString(key) || guard_exports.IsNumber(key) ? _Object_({ [key]: value }) : guard_exports.IsEqual(key, false) ? _Object_({ false: value }) : guard_exports.IsEqual(key, true) ? _Object_({ true: value }) : _Object_({});
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_number.mjs
function FromNumberKey(_key, value) {
  const result = CreateRecord(NumberKey, value);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_string.mjs
function FromStringKey(key, value) {
  return guard_exports.HasPropertyKey(key, "pattern") && (guard_exports.IsString(key.pattern) || key.pattern instanceof RegExp) ? CreateRecord(key.pattern.toString(), value) : CreateRecord(StringKey, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_template_literal.mjs
function FromTemplateKey(pattern, value) {
  const types = ParsePatternIntoTypes(pattern);
  const finite = IsTemplateLiteralFinite(types);
  const result = finite ? FromKey(TemplateLiteralDecode(pattern), value) : CreateRecord(pattern, value);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/flatten.mjs
function FlattenType(type) {
  const result = IsUnion(type) ? Flatten(type.anyOf) : [type];
  return result;
}
function Flatten(types) {
  return types.reduce((result, type) => {
    return [...result, ...FlattenType(type)];
  }, []);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key_union.mjs
function StringOrNumberCheck(types) {
  return types.some((type) => IsString3(type) || IsNumber3(type) || IsInteger2(type));
}
function TryBuildRecord(types, value) {
  return guard_exports.IsEqual(StringOrNumberCheck(types), true) ? CreateRecord(StringKey, value) : void 0;
}
function CreateProperties(types, value) {
  return types.reduce((result, left) => {
    return IsLiteral(left) && (guard_exports.IsString(left.const) || guard_exports.IsNumber(left.const)) ? { ...result, [left.const]: value } : result;
  }, {});
}
function CreateObject(types, value) {
  const properties = CreateProperties(types, value);
  const result = _Object_(properties);
  return result;
}
function FromUnionKey(types, value) {
  const flattened = Flatten(types);
  const record = TryBuildRecord(flattened, value);
  return IsSchema(record) ? record : CreateObject(flattened, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/from_key.mjs
function FromKey(key, value) {
  const result = IsAny(key) ? FromAnyKey(value) : IsBoolean3(key) ? FromBooleanKey(value) : IsEnum(key) ? FromEnumKey(key.enum, value) : IsInteger2(key) ? FromIntegerKey(key, value) : IsIntersect(key) ? FromIntersectKey(key.allOf, value) : IsLiteral(key) ? FromLiteralKey(key.const, value) : IsNumber3(key) ? FromNumberKey(key, value) : IsUnion(key) ? FromUnionKey(key.anyOf, value) : IsString3(key) ? FromStringKey(key, value) : IsTemplateLiteral(key) ? FromTemplateKey(key.pattern, value) : _Object_({});
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/record/instantiate.mjs
function RecordAction(key, value, options) {
  const result = CanInstantiate([key]) ? memory_exports.Update(FromKey(key, value), {}, options) : RecordDeferred(key, value, options);
  return result;
}
function RecordInstantiate(context, state, key, value, options) {
  const instantiatedKey = InstantiateType(context, state, key);
  const instantiatedValue = InstantiateType(context, state, value);
  return RecordAction(instantiatedKey, instantiatedValue, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/record.mjs
var IntegerKey = `^${IntegerPattern}$`;
var NumberKey = `^${NumberPattern}$`;
var StringKey = `^${StringPattern}$`;
function RecordDeferred(key, value, options = {}) {
  return Deferred("Record", [key, value], options);
}
function Record(key, value, options = {}) {
  return RecordAction(key, value, options);
}
function RecordFromPattern(key, value) {
  return CreateRecord(key, value);
}
function RecordPattern(type) {
  return guard_exports.Keys(type.patternProperties)[0];
}
function RecordKey(type) {
  const pattern = RecordPattern(type);
  const result = guard_exports.IsEqual(pattern, StringKey) ? String2() : guard_exports.IsEqual(pattern, IntegerKey) ? Integer() : guard_exports.IsEqual(pattern, NumberKey) ? Number2() : TemplateLiteralDecodeUnsafe(pattern);
  return result;
}
function RecordValue(type) {
  return type.patternProperties[RecordPattern(type)];
}
function IsRecord(value) {
  return IsKind(value, "Record");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/rest.mjs
function Rest(type) {
  return memory_exports.Create({ "~kind": "Rest" }, { type: "rest", items: type }, {});
}
function IsRest(value) {
  return IsKind(value, "Rest");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/this.mjs
function This(options) {
  return memory_exports.Create({ ["~kind"]: "This" }, { $ref: "#" }, options);
}
function IsThis(value) {
  return IsKind(value, "This");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/undefined.mjs
function Undefined(options) {
  return memory_exports.Create({ "~kind": "Undefined" }, { type: "undefined" }, options);
}
function IsUndefined2(value) {
  return IsKind(value, "Undefined");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/void.mjs
function Void(options) {
  return memory_exports.Create({ "~kind": "Void" }, { type: "void" }, options);
}
function IsVoid(value) {
  return IsKind(value, "Void");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/mapping.mjs
function IntrinsicOrCall(ref, parameters) {
  return guard_exports.IsEqual(ref, "Array") ? _Array_(parameters[0]) : guard_exports.IsEqual(ref, "AsyncIterator") ? AsyncIterator(parameters[0]) : guard_exports.IsEqual(ref, "Iterator") ? Iterator(parameters[0]) : guard_exports.IsEqual(ref, "Promise") ? _Promise_(parameters[0]) : guard_exports.IsEqual(ref, "Awaited") ? AwaitedDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Capitalize") ? CapitalizeDeferred(parameters[0]) : guard_exports.IsEqual(ref, "ConstructorParameters") ? ConstructorParametersDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Evaluate") ? EvaluateDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Exclude") ? ExcludeDeferred(parameters[0], parameters[1]) : guard_exports.IsEqual(ref, "Extract") ? ExtractDeferred(parameters[0], parameters[1]) : guard_exports.IsEqual(ref, "Index") ? IndexDeferred(parameters[0], parameters[1]) : guard_exports.IsEqual(ref, "InstanceType") ? InstanceTypeDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Lowercase") ? LowercaseDeferred(parameters[0]) : guard_exports.IsEqual(ref, "NonNullable") ? NonNullableDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Omit") ? OmitDeferred(parameters[0], parameters[1]) : guard_exports.IsEqual(ref, "Options") ? OptionsDeferred(parameters[0], parameters[1]) : guard_exports.IsEqual(ref, "Parameters") ? ParametersDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Partial") ? PartialDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Pick") ? PickDeferred(parameters[0], parameters[1]) : guard_exports.IsEqual(ref, "Readonly") ? ReadonlyObjectDeferred(parameters[0]) : guard_exports.IsEqual(ref, "KeyOf") ? KeyOfDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Record") ? RecordDeferred(parameters[0], parameters[1]) : guard_exports.IsEqual(ref, "Required") ? RequiredDeferred(parameters[0]) : guard_exports.IsEqual(ref, "ReturnType") ? ReturnTypeDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Uncapitalize") ? UncapitalizeDeferred(parameters[0]) : guard_exports.IsEqual(ref, "Uppercase") ? UppercaseDeferred(parameters[0]) : CallConstruct(Ref(ref), parameters);
}
function Unreachable2() {
  throw Error("Unreachable");
}
var DelimitedDecode = (input, result = []) => {
  return input.reduce((result2, left) => {
    return guard_exports.IsArray(left) && guard_exports.IsEqual(left.length, 2) ? [...result2, left[0]] : [...result2, left];
  }, []);
};
var Delimited = (input) => {
  const [left, right] = input;
  return DelimitedDecode([...left, ...right]);
};
function GenericParameterExtendsEqualsMapping(input) {
  return Parameter(input[0], input[2], input[4]);
}
function GenericParameterExtendsMapping(input) {
  return Parameter(input[0], input[2], input[2]);
}
function GenericParameterEqualsMapping(input) {
  return Parameter(input[0], Unknown(), input[2]);
}
function GenericParameterIdentifierMapping(input) {
  return Parameter(input, Unknown(), Unknown());
}
function GenericParameterMapping(input) {
  return input;
}
function GenericParameterListMapping(input) {
  return Delimited(input);
}
function GenericParametersMapping(input) {
  return input[1];
}
function GenericCallArgumentListMapping(input) {
  return Delimited(input);
}
function GenericCallArgumentsMapping(input) {
  return input[1];
}
function GenericCallMapping(input) {
  return IntrinsicOrCall(input[0], input[1]);
}
function OptionalSemiColonMapping(input) {
  return null;
}
function KeywordStringMapping(input) {
  return String2();
}
function KeywordNumberMapping(input) {
  return Number2();
}
function KeywordBooleanMapping(input) {
  return Boolean2();
}
function KeywordUndefinedMapping(input) {
  return Undefined();
}
function KeywordNullMapping(input) {
  return Null();
}
function KeywordIntegerMapping(input) {
  return Integer();
}
function KeywordBigIntMapping(input) {
  return BigInt2();
}
function KeywordUnknownMapping(input) {
  return Unknown();
}
function KeywordAnyMapping(input) {
  return Any();
}
function KeywordObjectMapping(input) {
  return _Object_({});
}
function KeywordNeverMapping(input) {
  return Never();
}
function KeywordSymbolMapping(input) {
  return Symbol2();
}
function KeywordVoidMapping(input) {
  return Void();
}
function KeywordThisMapping(input) {
  return This();
}
function KeywordMapping(input) {
  return input;
}
function TemplateInterpolateMapping(input) {
  return input[1];
}
function TemplateSpanMapping(input) {
  return Literal(input);
}
function TemplateBodyMapping(input) {
  return guard_exports.IsEqual(input.length, 3) ? [input[0], input[1], ...input[2]] : [input[0]];
}
function TemplateLiteralTypesMapping(input) {
  return input[1];
}
function TemplateLiteralMapping(input) {
  return TemplateLiteralDeferred(input);
}
function LiteralBigIntMapping(input) {
  return Literal(BigInt(input));
}
function LiteralBooleanMapping(input) {
  return Literal(guard_exports.IsEqual(input, "true"));
}
function LiteralNumberMapping(input) {
  return Literal(parseFloat(input));
}
function LiteralStringMapping(input) {
  return Literal(input);
}
function LiteralMapping(input) {
  return input;
}
function KeyOfMapping(input) {
  return input.length > 0;
}
function IndexArrayMapping(input) {
  return input.reduce((result, current) => {
    return guard_exports.IsEqual(current.length, 3) ? [...result, [current[1]]] : [...result, []];
  }, []);
}
function ExtendsMapping(input) {
  return guard_exports.IsEqual(input.length, 6) ? [input[1], input[3], input[5]] : [];
}
function BaseMapping(input) {
  return guard_exports.IsArray(input) && guard_exports.IsEqual(input.length, 3) ? input[1] : input;
}
var FactorIndexArray = (Type2, indexArray) => {
  return indexArray.reduce((result, left) => {
    const _left = left;
    return guard_exports.IsEqual(_left.length, 1) ? IndexDeferred(result, _left[0]) : guard_exports.IsEqual(_left.length, 0) ? _Array_(result) : Unreachable2();
  }, Type2);
};
var FactorExtends = (type, extend) => {
  return guard_exports.IsEqual(extend.length, 3) ? ConditionalDeferred(type, extend[0], extend[1], extend[2]) : type;
};
function FactorMapping(input) {
  const [keyOf, type, indexArray, extend] = input;
  return keyOf ? FactorExtends(KeyOfDeferred(FactorIndexArray(type, indexArray)), extend) : FactorExtends(FactorIndexArray(type, indexArray), extend);
}
function ExprBinaryMapping(left, rest) {
  return guard_exports.IsEqual(rest.length, 3) ? (() => {
    const [operator, right, next] = rest;
    const Schema = ExprBinaryMapping(right, next);
    if (guard_exports.IsEqual(operator, "&")) {
      return IsIntersect(Schema) ? Intersect([left, ...Schema.allOf]) : Intersect([left, Schema]);
    }
    if (guard_exports.IsEqual(operator, "|")) {
      return IsUnion(Schema) ? Union([left, ...Schema.anyOf]) : Union([left, Schema]);
    }
    Unreachable2();
  })() : left;
}
function ExprTermTailMapping(input) {
  return input;
}
function ExprTermMapping(input) {
  const [left, rest] = input;
  return ExprBinaryMapping(left, rest);
}
function ExprTailMapping(input) {
  return input;
}
function ExprMapping(input) {
  const [left, rest] = input;
  return ExprBinaryMapping(left, rest);
}
function ExprReadonlyMapping(input) {
  return ImmutableAdd(input[1]);
}
function ExprPipeMapping(input) {
  return input[1];
}
function GenericTypeMapping(input) {
  return Generic(input[0], input[2]);
}
function InferTypeMapping(input) {
  return guard_exports.IsEqual(input.length, 4) ? Infer(input[1], input[3]) : guard_exports.IsEqual(input.length, 2) ? Infer(input[1], Unknown()) : Unreachable2();
}
function TypeMapping(input) {
  return input;
}
function PropertyKeyNumberMapping(input) {
  return `${input}`;
}
function PropertyKeyIdentMapping(input) {
  return input;
}
function PropertyKeyQuotedMapping(input) {
  return input;
}
function PropertyKeyIndexMapping(input) {
  return IsInteger2(input[3]) ? IntegerKey : IsNumber3(input[3]) ? NumberKey : IsSymbol2(input[3]) ? StringKey : IsString3(input[3]) ? StringKey : Unreachable2();
}
function PropertyKeyMapping(input) {
  return input;
}
function ReadonlyMapping(input) {
  return input.length > 0;
}
function OptionalMapping(input) {
  return input.length > 0;
}
function PropertyMapping(input) {
  const [isReadonly, key, isOptional, _colon, type] = input;
  return {
    [key]: isReadonly && isOptional ? ReadonlyAdd(OptionalAdd(type)) : isReadonly && !isOptional ? ReadonlyAdd(type) : !isReadonly && isOptional ? OptionalAdd(type) : type
  };
}
function PropertyDelimiterMapping(input) {
  return input;
}
function PropertyListMapping(input) {
  return Delimited(input);
}
function PropertiesReduce(propertyList) {
  return propertyList.reduce((result, left) => {
    const isPatternProperties = guard_exports.HasPropertyKey(left, IntegerKey) || guard_exports.HasPropertyKey(left, NumberKey) || guard_exports.HasPropertyKey(left, StringKey);
    return isPatternProperties ? [result[0], memory_exports.Assign(result[1], left)] : [memory_exports.Assign(result[0], left), result[1]];
  }, [{}, {}]);
}
function PropertiesMapping(input) {
  return PropertiesReduce(input[1]);
}
function _Object_Mapping(input) {
  const [properties, patternProperties] = input;
  const options = guard_exports.IsEqual(guard_exports.Keys(patternProperties).length, 0) ? {} : { patternProperties };
  return _Object_(properties, options);
}
function ElementNamedMapping(input) {
  return guard_exports.IsEqual(input.length, 5) ? ReadonlyAdd(OptionalAdd(input[4])) : guard_exports.IsEqual(input.length, 3) ? input[2] : guard_exports.IsEqual(input.length, 4) ? guard_exports.IsEqual(input[2], "readonly") ? ReadonlyAdd(input[3]) : OptionalAdd(input[3]) : Unreachable2();
}
function ElementReadonlyOptionalMapping(input) {
  return ReadonlyAdd(OptionalAdd(input[1]));
}
function ElementReadonlyMapping(input) {
  return ReadonlyAdd(input[1]);
}
function ElementOptionalMapping(input) {
  return OptionalAdd(input[0]);
}
function ElementBaseMapping(input) {
  return input;
}
function ElementMapping(input) {
  return guard_exports.IsEqual(input.length, 2) ? Rest(input[1]) : guard_exports.IsEqual(input.length, 1) ? input[0] : Unreachable2();
}
function ElementListMapping(input) {
  return Delimited(input);
}
function TupleMapping(input) {
  return Tuple(input[1]);
}
function ParameterReadonlyOptionalMapping(input) {
  return ReadonlyAdd(OptionalAdd(input[4]));
}
function ParameterReadonlyMapping(input) {
  return ReadonlyAdd(input[3]);
}
function ParameterOptionalMapping(input) {
  return OptionalAdd(input[3]);
}
function ParameterTypeMapping(input) {
  return input[2];
}
function ParameterBaseMapping(input) {
  return input;
}
function ParameterMapping(input) {
  return guard_exports.IsEqual(input.length, 2) ? Rest(input[1]) : guard_exports.IsEqual(input.length, 1) ? input[0] : Unreachable2();
}
function ParameterListMapping(input) {
  return Delimited(input);
}
function _Function_Mapping(input) {
  return _Function_(input[1], input[4]);
}
function ConstructorMapping(input) {
  return Constructor(input[2], input[5]);
}
function ApplyReadonly(state, type) {
  return guard_exports.IsEqual(state, "remove") ? ReadonlyRemoveAction(type) : guard_exports.IsEqual(state, "add") ? ReadonlyAddAction(type) : type;
}
function MappedReadonlyMapping(input) {
  return guard_exports.IsEqual(input.length, 2) && guard_exports.IsEqual(input[0], "-") ? "remove" : guard_exports.IsEqual(input.length, 2) && guard_exports.IsEqual(input[0], "+") ? "add" : guard_exports.IsEqual(input.length, 1) ? "add" : "none";
}
function ApplyOptional(state, type) {
  return guard_exports.IsEqual(state, "remove") ? OptionalRemoveAction(type) : guard_exports.IsEqual(state, "add") ? OptionalAddAction(type) : type;
}
function MappedOptionalMapping(input) {
  return guard_exports.IsEqual(input.length, 2) && guard_exports.IsEqual(input[0], "-") ? "remove" : guard_exports.IsEqual(input.length, 2) && guard_exports.IsEqual(input[0], "+") ? "add" : guard_exports.IsEqual(input.length, 1) ? "add" : "none";
}
function MappedAsMapping(input) {
  return guard_exports.IsEqual(input.length, 2) ? [input[1]] : [];
}
function MappedMapping(input) {
  return guard_exports.IsArray(input[6]) && guard_exports.IsEqual(input[6].length, 1) ? MappedDeferred(Identifier(input[3]), input[5], input[6][0], ApplyReadonly(input[1], ApplyOptional(input[8], input[10]))) : MappedDeferred(Identifier(input[3]), input[5], Ref(input[3]), ApplyReadonly(input[1], ApplyOptional(input[8], input[10])));
}
function ReferenceMapping(input) {
  return Ref(input);
}
function OptionsMapping(input) {
  return OptionsDeferred(input[2], input[4]);
}
function JsonNumberMapping(input) {
  return parseFloat(input);
}
function JsonBooleanMapping(input) {
  return guard_exports.IsEqual(input, "true");
}
function JsonStringMapping(input) {
  return input;
}
function JsonNullMapping(input) {
  return null;
}
function JsonPropertyMapping(input) {
  return { [input[0]]: input[2] };
}
function JsonPropertyListMapping(input) {
  return Delimited(input);
}
function JsonObjectMappingReduce(propertyList) {
  return propertyList.reduce((result, left) => {
    return memory_exports.Assign(result, left);
  }, {});
}
function JsonObjectMapping(input) {
  return JsonObjectMappingReduce(input[1]);
}
function JsonElementListMapping(input) {
  return Delimited(input);
}
function JsonArrayMapping(input) {
  return input[1];
}
function JsonMapping(input) {
  return input;
}
function PatternBigIntMapping(input) {
  return BigInt2();
}
function PatternStringMapping(input) {
  return String2();
}
function PatternNumberMapping(input) {
  return Number2();
}
function PatternIntegerMapping(input) {
  return Integer();
}
function PatternNeverMapping(input) {
  return Never();
}
function PatternTextMapping(input) {
  return Literal(input);
}
function PatternBaseMapping(input) {
  return input;
}
function PatternGroupMapping(input) {
  return Union(input[1]);
}
function PatternUnionMapping(input) {
  return input.length === 3 ? [...input[0], ...input[2]] : input.length === 1 ? [...input[0]] : [];
}
function PatternTermMapping(input) {
  return [input[0], ...input[1]];
}
function PatternBodyMapping(input) {
  return input;
}
function PatternMapping(input) {
  return input[1];
}
function InterfaceDeclarationHeritageListMapping(input) {
  return Delimited(input);
}
function InterfaceDeclarationHeritageMapping(input) {
  return guard_exports.IsEqual(input.length, 2) ? input[1] : [];
}
function InterfaceDeclarationGenericMapping(input) {
  const parameters = input[2];
  const heritage = input[3];
  const [properties, patternProperties] = input[4];
  const options = guard_exports.IsEqual(guard_exports.Keys(patternProperties).length, 0) ? {} : { patternProperties };
  return { [input[1]]: Generic(parameters, InterfaceDeferred(heritage, properties, options)) };
}
function InterfaceDeclarationMapping(input) {
  const heritage = input[2];
  const [properties, patternProperties] = input[3];
  const options = guard_exports.IsEqual(guard_exports.Keys(patternProperties).length, 0) ? {} : { patternProperties };
  return { [input[1]]: InterfaceDeferred(heritage, properties, options) };
}
function TypeAliasDeclarationGenericMapping(input) {
  return { [input[1]]: Generic(input[2], input[4]) };
}
function TypeAliasDeclarationMapping(input) {
  return { [input[1]]: input[3] };
}
function ExportKeywordMapping(input) {
  return null;
}
function ModuleDeclarationDelimiterMapping(input) {
  return input;
}
function ModuleDeclarationListMapping(input) {
  return PropertiesReduce(Delimited(input));
}
function ModuleDeclarationMapping(input) {
  return input[1];
}
function ModuleMapping(input) {
  const moduleDeclaration = input[0];
  const moduleDeclarationList = input[1];
  return ModuleDeferred(memory_exports.Assign(moduleDeclaration, moduleDeclarationList[0]));
}
function ScriptMapping(input) {
  return input;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/internal/match.mjs
function IsMatch(value) {
  return IsEqual(value.length, 2);
}
function Match2(input, ok, fail) {
  return IsMatch(input) ? ok(input[0], input[1]) : fail();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/internal/take.mjs
function TakeVariant(variant, input) {
  return IsEqual(input.indexOf(variant), 0) ? [variant, input.slice(variant.length)] : [];
}
function Take(variants, input) {
  for (let i = 0; i < variants.length; i++) {
    const result = TakeVariant(variants[i], input);
    if (IsMatch(result))
      return result;
  }
  return [];
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/internal/char.mjs
function Range(start, end) {
  return Array.from({ length: end - start + 1 }, (_, i) => String.fromCharCode(start + i));
}
var Alpha = [
  ...Range(97, 122),
  // Lowercase
  ...Range(65, 90)
  // Uppercase
];
var Zero = "0";
var NonZero = Range(49, 57);
var Digit = [Zero, ...NonZero];
var WhiteSpace = " ";
var NewLine = "\n";
var UnderScore = "_";
var Dot = ".";
var DollarSign = "$";
var Hyphen = "-";

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/internal/trim.mjs
var LineComment = "//";
var OpenComment = "/*";
var CloseComment = "*/";
function DiscardMultilineComment(input) {
  const index = input.indexOf(CloseComment);
  const result = IsEqual(index, -1) ? "" : input.slice(index + 2);
  return result;
}
function DiscardLineComment(input) {
  const index = input.indexOf(NewLine);
  const result = IsEqual(index, -1) ? "" : input.slice(index);
  return result;
}
function TrimStartUntilNewline(input) {
  return input.replace(/^[ \t\r\f\v]+/, "");
}
function TrimWhitespace(input) {
  const trimmed = TrimStartUntilNewline(input);
  return trimmed.startsWith(OpenComment) ? TrimWhitespace(DiscardMultilineComment(trimmed.slice(2))) : trimmed.startsWith(LineComment) ? TrimWhitespace(DiscardLineComment(trimmed.slice(2))) : trimmed;
}
function Trim(input) {
  const trimmed = input.trimStart();
  return trimmed.startsWith(OpenComment) ? Trim(DiscardMultilineComment(trimmed.slice(2))) : trimmed.startsWith(LineComment) ? Trim(DiscardLineComment(trimmed.slice(2))) : trimmed;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/internal/optional.mjs
function Optional2(value, input) {
  return Match2(Take([value], input), (Optional4, Rest2) => [Optional4, Rest2], () => ["", input]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/internal/many.mjs
function IsDiscard(discard, input) {
  return discard.includes(input);
}
function Many(allowed, discard, input, result = "") {
  return Match2(Take(allowed, input), (Char, Rest2) => IsDiscard(discard, Char) ? Many(allowed, discard, Rest2, result) : Many(allowed, discard, Rest2, `${result}${Char}`), () => [result, input]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/unsigned_integer.mjs
function TakeNonZero(input) {
  return Take(NonZero, input);
}
var AllowedDigits = [...Digit, UnderScore];
function TakeDigits(input) {
  return Many(AllowedDigits, [UnderScore], input);
}
function TakeUnsignedInteger(input) {
  return Match2(Take([Zero], input), (Zero2, ZeroRest) => [Zero2, ZeroRest], () => Match2(
    TakeNonZero(input),
    (NonZero2, NonZeroRest) => Match2(TakeDigits(NonZeroRest), (Digits, DigitsRest) => [`${NonZero2}${Digits}`, DigitsRest], () => []),
    // fail: did not match Digits
    () => []
  ));
}
function UnsignedInteger(input) {
  return TakeUnsignedInteger(Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/integer.mjs
function TakeSign(input) {
  return Optional2(Hyphen, input);
}
function TakeSignedInteger(input) {
  return Match2(
    TakeSign(input),
    (Sign, SignRest) => Match2(UnsignedInteger(SignRest), (UnsignedInteger2, UnsignedIntegerRest) => [`${Sign}${UnsignedInteger2}`, UnsignedIntegerRest], () => []),
    // fail: did not match unsigned integer
    () => []
  );
}
function Integer2(input) {
  return TakeSignedInteger(Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/bigint.mjs
function TakeBigInt(input) {
  return Match2(
    Integer2(input),
    (Integer3, IntegerRest) => Match2(Take(["n"], IntegerRest), (_N, NRest) => [`${Integer3}`, NRest], () => []),
    // fail: did not match 'n'
    () => []
  );
}
function BigInt3(input) {
  return TakeBigInt(input);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/const.mjs
function TakeConst(const_, input) {
  return Take([const_], input);
}
function Const(const_, input) {
  return IsEqual(const_, "") ? ["", input] : const_.startsWith(NewLine) ? TakeConst(const_, TrimWhitespace(input)) : const_.startsWith(WhiteSpace) ? TakeConst(const_, input) : TakeConst(const_, Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/ident.mjs
var Initial = [...Alpha, UnderScore, DollarSign];
function TakeInitial(input) {
  return Take(Initial, input);
}
var Remaining = [...Initial, ...Digit];
function TakeRemaining(input, result = "") {
  return Match2(Take(Remaining, input), (Remaining2, RemainingRest) => TakeRemaining(RemainingRest, `${result}${Remaining2}`), () => [result, input]);
}
function TakeIdent(input) {
  return Match2(
    TakeInitial(input),
    (Initial2, InitialRest) => Match2(TakeRemaining(InitialRest), (Remaining2, RemainingRest) => [`${Initial2}${Remaining2}`, RemainingRest], () => []),
    // fail: did not match Remaining
    () => []
  );
}
function Ident(input) {
  return TakeIdent(Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/unsigned_number.mjs
var AllowedDigits2 = [...Digit, UnderScore];
function IsLeadingDot(input) {
  return IsMatch(Take([Dot], input));
}
function TakeFractional(input) {
  return Match2(Many(AllowedDigits2, [UnderScore], input), (Digits, DigitsRest) => IsEqual(Digits, "") ? [] : [Digits, DigitsRest], () => []);
}
function LeadingDot(input) {
  return Match2(
    Take([Dot], input),
    (Dot2, DotRest) => Match2(TakeFractional(DotRest), (Fractional, FractionalRest) => [`0${Dot2}${Fractional}`, FractionalRest], () => []),
    // fail: did not match Fractional
    () => []
  );
}
function LeadingInteger(input) {
  return Match2(
    UnsignedInteger(input),
    (Integer3, IntegerRest) => Match2(
      Take([Dot], IntegerRest),
      (Dot2, DotRest) => Match2(TakeFractional(DotRest), (Fractional, FractionalRest) => [`${Integer3}${Dot2}${Fractional}`, FractionalRest], () => [`${Integer3}`, DotRest]),
      // fail: did not match Fractional, use Integer
      () => [`${Integer3}`, IntegerRest]
    ),
    // fail: did not match Dot, use Integer
    () => []
  );
}
function TakeUnsignedNumber(input) {
  return IsLeadingDot(input) ? LeadingDot(input) : LeadingInteger(input);
}
function UnsignedNumber(input) {
  return TakeUnsignedNumber(Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/number.mjs
function TakeSign2(input) {
  return Optional2(Hyphen, input);
}
function TakeSignedNumber(input) {
  return Match2(
    TakeSign2(input),
    (Sign, SignRest) => Match2(UnsignedNumber(SignRest), (UnsignedInteger2, UnsignedIntegerRest) => [`${Sign}${UnsignedInteger2}`, UnsignedIntegerRest], () => []),
    // fail: did not match unsigned integer
    () => []
  );
}
function Number3(input) {
  return TakeSignedNumber(Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/until.mjs
function TakeOne(input) {
  const result = IsEqual(input, "") ? [] : [input.slice(0, 1), input.slice(1)];
  return result;
}
function IsInputMatchSentinal(end, input) {
  return TakeLeft(end, (left, right) => input.startsWith(left) ? true : IsInputMatchSentinal(right, input), () => false);
}
function Until(end, input, result = "") {
  return Match2(
    TakeOne(input),
    (One, Rest2) => IsInputMatchSentinal(end, input) ? [result, input] : Until(end, Rest2, `${result}${One}`),
    () => []
  );
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/span.mjs
function MultiLine(start, end, input) {
  return Match2(
    Take([start], input),
    (_, Rest2) => Match2(
      Until([end], Rest2),
      (Until2, UntilRest) => Match2(Take([end], UntilRest), (_2, Rest3) => [`${Until2}`, Rest3], () => []),
      // fail: did not match End
      () => []
    ),
    // fail: did not match Until
    () => []
  );
}
function SingleLine(start, end, input) {
  return Match2(
    Take([start], input),
    (_, Rest2) => Match2(
      Until([NewLine, end], Rest2),
      (Until2, UntilRest) => Match2(Take([end], UntilRest), (_2, EndRest) => [`${Until2}`, EndRest], () => []),
      // fail: did not match End
      () => []
    ),
    // fail: did not match Until
    () => []
  );
}
function Span(start, end, multiLine, input) {
  return multiLine ? MultiLine(start, end, Trim(input)) : SingleLine(start, end, Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/string.mjs
function TakeInitial2(quotes, input) {
  return Take(quotes, input);
}
function TakeSpan(quote, input) {
  return Span(quote, quote, false, input);
}
function TakeString(quotes, input) {
  return Match2(TakeInitial2(quotes, input), (Initial2, InitialRest) => TakeSpan(Initial2, `${Initial2}${InitialRest}`), () => []);
}
function String3(quotes, input) {
  return TakeString(quotes, Trim(input));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/token/until_1.mjs
function Until_1(end, input) {
  return Match2(Until(end, input), (Until2, UntilRest) => IsEqual(Until2, "") ? [] : [Until2, UntilRest], () => []);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/parser.mjs
var If = (result, left, right = () => []) => result.length === 2 ? left(result) : right();
var GenericParameterExtendsEquals = (input) => If(If(Ident(input), ([_0, input2]) => If(Const("extends", input2), ([_1, input3]) => If(Type(input3), ([_2, input4]) => If(Const("=", input4), ([_3, input5]) => If(Type(input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [GenericParameterExtendsEqualsMapping(_0), input2]);
var GenericParameterExtends = (input) => If(If(Ident(input), ([_0, input2]) => If(Const("extends", input2), ([_1, input3]) => If(Type(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [GenericParameterExtendsMapping(_0), input2]);
var GenericParameterEquals = (input) => If(If(Ident(input), ([_0, input2]) => If(Const("=", input2), ([_1, input3]) => If(Type(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [GenericParameterEqualsMapping(_0), input2]);
var GenericParameterIdentifier = (input) => If(Ident(input), ([_0, input2]) => [GenericParameterIdentifierMapping(_0), input2]);
var GenericParameter = (input) => If(If(GenericParameterExtendsEquals(input), ([_0, input2]) => [_0, input2], () => If(GenericParameterExtends(input), ([_0, input2]) => [_0, input2], () => If(GenericParameterEquals(input), ([_0, input2]) => [_0, input2], () => If(GenericParameterIdentifier(input), ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [GenericParameterMapping(_0), input2]);
var GenericParameterList_0 = (input, result = []) => If(If(GenericParameter(input), ([_0, input2]) => If(Const(",", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => GenericParameterList_0(input2, [...result, _0]), () => [result, input]);
var GenericParameterList = (input) => If(If(GenericParameterList_0(input), ([_0, input2]) => If(If(If(GenericParameter(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [GenericParameterListMapping(_0), input2]);
var GenericParameters = (input) => If(If(Const("<", input), ([_0, input2]) => If(GenericParameterList(input2), ([_1, input3]) => If(Const(">", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [GenericParametersMapping(_0), input2]);
var GenericCallArgumentList_0 = (input, result = []) => If(If(Type(input), ([_0, input2]) => If(Const(",", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => GenericCallArgumentList_0(input2, [...result, _0]), () => [result, input]);
var GenericCallArgumentList = (input) => If(If(GenericCallArgumentList_0(input), ([_0, input2]) => If(If(If(Type(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [GenericCallArgumentListMapping(_0), input2]);
var GenericCallArguments = (input) => If(If(Const("<", input), ([_0, input2]) => If(GenericCallArgumentList(input2), ([_1, input3]) => If(Const(">", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [GenericCallArgumentsMapping(_0), input2]);
var GenericCall = (input) => If(If(Ident(input), ([_0, input2]) => If(GenericCallArguments(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [GenericCallMapping(_0), input2]);
var OptionalSemiColon = (input) => If(If(If(Const(";", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [OptionalSemiColonMapping(_0), input2]);
var KeywordString = (input) => If(Const("string", input), ([_0, input2]) => [KeywordStringMapping(_0), input2]);
var KeywordNumber = (input) => If(Const("number", input), ([_0, input2]) => [KeywordNumberMapping(_0), input2]);
var KeywordBoolean = (input) => If(Const("boolean", input), ([_0, input2]) => [KeywordBooleanMapping(_0), input2]);
var KeywordUndefined = (input) => If(Const("undefined", input), ([_0, input2]) => [KeywordUndefinedMapping(_0), input2]);
var KeywordNull = (input) => If(Const("null", input), ([_0, input2]) => [KeywordNullMapping(_0), input2]);
var KeywordInteger = (input) => If(Const("integer", input), ([_0, input2]) => [KeywordIntegerMapping(_0), input2]);
var KeywordBigInt = (input) => If(Const("bigint", input), ([_0, input2]) => [KeywordBigIntMapping(_0), input2]);
var KeywordUnknown = (input) => If(Const("unknown", input), ([_0, input2]) => [KeywordUnknownMapping(_0), input2]);
var KeywordAny = (input) => If(Const("any", input), ([_0, input2]) => [KeywordAnyMapping(_0), input2]);
var KeywordObject = (input) => If(Const("object", input), ([_0, input2]) => [KeywordObjectMapping(_0), input2]);
var KeywordNever = (input) => If(Const("never", input), ([_0, input2]) => [KeywordNeverMapping(_0), input2]);
var KeywordSymbol = (input) => If(Const("symbol", input), ([_0, input2]) => [KeywordSymbolMapping(_0), input2]);
var KeywordVoid = (input) => If(Const("void", input), ([_0, input2]) => [KeywordVoidMapping(_0), input2]);
var KeywordThis = (input) => If(Const("this", input), ([_0, input2]) => [KeywordThisMapping(_0), input2]);
var Keyword = (input) => If(If(KeywordString(input), ([_0, input2]) => [_0, input2], () => If(KeywordNumber(input), ([_0, input2]) => [_0, input2], () => If(KeywordBoolean(input), ([_0, input2]) => [_0, input2], () => If(KeywordUndefined(input), ([_0, input2]) => [_0, input2], () => If(KeywordNull(input), ([_0, input2]) => [_0, input2], () => If(KeywordInteger(input), ([_0, input2]) => [_0, input2], () => If(KeywordBigInt(input), ([_0, input2]) => [_0, input2], () => If(KeywordUnknown(input), ([_0, input2]) => [_0, input2], () => If(KeywordAny(input), ([_0, input2]) => [_0, input2], () => If(KeywordObject(input), ([_0, input2]) => [_0, input2], () => If(KeywordNever(input), ([_0, input2]) => [_0, input2], () => If(KeywordSymbol(input), ([_0, input2]) => [_0, input2], () => If(KeywordVoid(input), ([_0, input2]) => [_0, input2], () => If(KeywordThis(input), ([_0, input2]) => [_0, input2], () => [])))))))))))))), ([_0, input2]) => [KeywordMapping(_0), input2]);
var TemplateInterpolate = (input) => If(If(Const("${", input), ([_0, input2]) => If(Type(input2), ([_1, input3]) => If(Const("}", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [TemplateInterpolateMapping(_0), input2]);
var TemplateSpan = (input) => If(Until(["${", "`"], input), ([_0, input2]) => [TemplateSpanMapping(_0), input2]);
var TemplateBody = (input) => If(If(If(TemplateSpan(input), ([_0, input2]) => If(TemplateInterpolate(input2), ([_1, input3]) => If(TemplateBody(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [_0, input2], () => If(If(TemplateSpan(input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If(If(TemplateSpan(input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => []))), ([_0, input2]) => [TemplateBodyMapping(_0), input2]);
var TemplateLiteralTypes = (input) => If(If(Const("`", input), ([_0, input2]) => If(TemplateBody(input2), ([_1, input3]) => If(Const("`", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [TemplateLiteralTypesMapping(_0), input2]);
var TemplateLiteral = (input) => If(TemplateLiteralTypes(input), ([_0, input2]) => [TemplateLiteralMapping(_0), input2]);
var LiteralBigInt = (input) => If(BigInt3(input), ([_0, input2]) => [LiteralBigIntMapping(_0), input2]);
var LiteralBoolean = (input) => If(If(Const("true", input), ([_0, input2]) => [_0, input2], () => If(Const("false", input), ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [LiteralBooleanMapping(_0), input2]);
var LiteralNumber = (input) => If(Number3(input), ([_0, input2]) => [LiteralNumberMapping(_0), input2]);
var LiteralString = (input) => If(String3(["'", '"'], input), ([_0, input2]) => [LiteralStringMapping(_0), input2]);
var Literal2 = (input) => If(If(LiteralBigInt(input), ([_0, input2]) => [_0, input2], () => If(LiteralBoolean(input), ([_0, input2]) => [_0, input2], () => If(LiteralNumber(input), ([_0, input2]) => [_0, input2], () => If(LiteralString(input), ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [LiteralMapping(_0), input2]);
var KeyOf = (input) => If(If(If(Const("keyof", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [KeyOfMapping(_0), input2]);
var IndexArray_0 = (input, result = []) => If(If(If(Const("[", input), ([_0, input2]) => If(Type(input2), ([_1, input3]) => If(Const("]", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [_0, input2], () => If(If(Const("[", input), ([_0, input2]) => If(Const("]", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => IndexArray_0(input2, [...result, _0]), () => [result, input]);
var IndexArray = (input) => If(IndexArray_0(input), ([_0, input2]) => [IndexArrayMapping(_0), input2]);
var Extends = (input) => If(If(If(Const("extends", input), ([_0, input2]) => If(Type(input2), ([_1, input3]) => If(Const("?", input3), ([_2, input4]) => If(Type(input4), ([_3, input5]) => If(Const(":", input5), ([_4, input6]) => If(Type(input6), ([_5, input7]) => [[_0, _1, _2, _3, _4, _5], input7])))))), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [ExtendsMapping(_0), input2]);
var Base2 = (input) => If(If(If(Const("(", input), ([_0, input2]) => If(Type(input2), ([_1, input3]) => If(Const(")", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [_0, input2], () => If(Keyword(input), ([_0, input2]) => [_0, input2], () => If(_Object_2(input), ([_0, input2]) => [_0, input2], () => If(Tuple2(input), ([_0, input2]) => [_0, input2], () => If(TemplateLiteral(input), ([_0, input2]) => [_0, input2], () => If(Literal2(input), ([_0, input2]) => [_0, input2], () => If(Constructor2(input), ([_0, input2]) => [_0, input2], () => If(_Function_2(input), ([_0, input2]) => [_0, input2], () => If(Mapped(input), ([_0, input2]) => [_0, input2], () => If(Options(input), ([_0, input2]) => [_0, input2], () => If(GenericCall(input), ([_0, input2]) => [_0, input2], () => If(Reference(input), ([_0, input2]) => [_0, input2], () => [])))))))))))), ([_0, input2]) => [BaseMapping(_0), input2]);
var Factor = (input) => If(If(KeyOf(input), ([_0, input2]) => If(Base2(input2), ([_1, input3]) => If(IndexArray(input3), ([_2, input4]) => If(Extends(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [FactorMapping(_0), input2]);
var ExprTermTail = (input) => If(If(If(Const("&", input), ([_0, input2]) => If(Factor(input2), ([_1, input3]) => If(ExprTermTail(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [ExprTermTailMapping(_0), input2]);
var ExprTerm = (input) => If(If(Factor(input), ([_0, input2]) => If(ExprTermTail(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ExprTermMapping(_0), input2]);
var ExprTail = (input) => If(If(If(Const("|", input), ([_0, input2]) => If(ExprTerm(input2), ([_1, input3]) => If(ExprTail(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [ExprTailMapping(_0), input2]);
var Expr = (input) => If(If(ExprTerm(input), ([_0, input2]) => If(ExprTail(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ExprMapping(_0), input2]);
var ExprReadonly = (input) => If(If(Const("readonly", input), ([_0, input2]) => If(Expr(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ExprReadonlyMapping(_0), input2]);
var ExprPipe = (input) => If(If(Const("|", input), ([_0, input2]) => If(Expr(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ExprPipeMapping(_0), input2]);
var GenericType = (input) => If(If(GenericParameters(input), ([_0, input2]) => If(Const("=", input2), ([_1, input3]) => If(Type(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [GenericTypeMapping(_0), input2]);
var InferType = (input) => If(If(If(Const("infer", input), ([_0, input2]) => If(Ident(input2), ([_1, input3]) => If(Const("extends", input3), ([_2, input4]) => If(Expr(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [_0, input2], () => If(If(Const("infer", input), ([_0, input2]) => If(Ident(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [InferTypeMapping(_0), input2]);
var Type = (input) => If(If(InferType(input), ([_0, input2]) => [_0, input2], () => If(ExprPipe(input), ([_0, input2]) => [_0, input2], () => If(ExprReadonly(input), ([_0, input2]) => [_0, input2], () => If(Expr(input), ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [TypeMapping(_0), input2]);
var PropertyKeyNumber = (input) => If(Number3(input), ([_0, input2]) => [PropertyKeyNumberMapping(_0), input2]);
var PropertyKeyIdent = (input) => If(Ident(input), ([_0, input2]) => [PropertyKeyIdentMapping(_0), input2]);
var PropertyKeyQuoted = (input) => If(String3(["'", '"'], input), ([_0, input2]) => [PropertyKeyQuotedMapping(_0), input2]);
var PropertyKeyIndex = (input) => If(If(Const("[", input), ([_0, input2]) => If(Ident(input2), ([_1, input3]) => If(Const(":", input3), ([_2, input4]) => If(If(KeywordInteger(input4), ([_02, input5]) => [_02, input5], () => If(KeywordNumber(input4), ([_02, input5]) => [_02, input5], () => If(KeywordString(input4), ([_02, input5]) => [_02, input5], () => If(KeywordSymbol(input4), ([_02, input5]) => [_02, input5], () => [])))), ([_3, input5]) => If(Const("]", input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [PropertyKeyIndexMapping(_0), input2]);
var PropertyKey = (input) => If(If(PropertyKeyNumber(input), ([_0, input2]) => [_0, input2], () => If(PropertyKeyIdent(input), ([_0, input2]) => [_0, input2], () => If(PropertyKeyQuoted(input), ([_0, input2]) => [_0, input2], () => If(PropertyKeyIndex(input), ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [PropertyKeyMapping(_0), input2]);
var Readonly2 = (input) => If(If(If(Const("readonly", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [ReadonlyMapping(_0), input2]);
var Optional3 = (input) => If(If(If(Const("?", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [OptionalMapping(_0), input2]);
var Property = (input) => If(If(Readonly2(input), ([_0, input2]) => If(PropertyKey(input2), ([_1, input3]) => If(Optional3(input3), ([_2, input4]) => If(Const(":", input4), ([_3, input5]) => If(Type(input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [PropertyMapping(_0), input2]);
var PropertyDelimiter = (input) => If(If(If(Const(",", input), ([_0, input2]) => If(Const("\n", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(Const(";", input), ([_0, input2]) => If(Const("\n", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(Const(",", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If(If(Const(";", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If(If(Const("\n", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => []))))), ([_0, input2]) => [PropertyDelimiterMapping(_0), input2]);
var PropertyList_0 = (input, result = []) => If(If(Property(input), ([_0, input2]) => If(PropertyDelimiter(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => PropertyList_0(input2, [...result, _0]), () => [result, input]);
var PropertyList = (input) => If(If(PropertyList_0(input), ([_0, input2]) => If(If(If(Property(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [PropertyListMapping(_0), input2]);
var Properties = (input) => If(If(Const("{", input), ([_0, input2]) => If(PropertyList(input2), ([_1, input3]) => If(Const("}", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [PropertiesMapping(_0), input2]);
var _Object_2 = (input) => If(Properties(input), ([_0, input2]) => [_Object_Mapping(_0), input2]);
var ElementNamed = (input) => If(If(If(Ident(input), ([_0, input2]) => If(Const("?", input2), ([_1, input3]) => If(Const(":", input3), ([_2, input4]) => If(Const("readonly", input4), ([_3, input5]) => If(Type(input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [_0, input2], () => If(If(Ident(input), ([_0, input2]) => If(Const(":", input2), ([_1, input3]) => If(Const("readonly", input3), ([_2, input4]) => If(Type(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [_0, input2], () => If(If(Ident(input), ([_0, input2]) => If(Const("?", input2), ([_1, input3]) => If(Const(":", input3), ([_2, input4]) => If(Type(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [_0, input2], () => If(If(Ident(input), ([_0, input2]) => If(Const(":", input2), ([_1, input3]) => If(Type(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [ElementNamedMapping(_0), input2]);
var ElementReadonlyOptional = (input) => If(If(Const("readonly", input), ([_0, input2]) => If(Type(input2), ([_1, input3]) => If(Const("?", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [ElementReadonlyOptionalMapping(_0), input2]);
var ElementReadonly = (input) => If(If(Const("readonly", input), ([_0, input2]) => If(Type(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ElementReadonlyMapping(_0), input2]);
var ElementOptional = (input) => If(If(Type(input), ([_0, input2]) => If(Const("?", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ElementOptionalMapping(_0), input2]);
var ElementBase = (input) => If(If(ElementNamed(input), ([_0, input2]) => [_0, input2], () => If(ElementReadonlyOptional(input), ([_0, input2]) => [_0, input2], () => If(ElementReadonly(input), ([_0, input2]) => [_0, input2], () => If(ElementOptional(input), ([_0, input2]) => [_0, input2], () => If(Type(input), ([_0, input2]) => [_0, input2], () => []))))), ([_0, input2]) => [ElementBaseMapping(_0), input2]);
var Element = (input) => If(If(If(Const("...", input), ([_0, input2]) => If(ElementBase(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(ElementBase(input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [ElementMapping(_0), input2]);
var ElementList_0 = (input, result = []) => If(If(Element(input), ([_0, input2]) => If(Const(",", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => ElementList_0(input2, [...result, _0]), () => [result, input]);
var ElementList = (input) => If(If(ElementList_0(input), ([_0, input2]) => If(If(If(Element(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ElementListMapping(_0), input2]);
var Tuple2 = (input) => If(If(Const("[", input), ([_0, input2]) => If(ElementList(input2), ([_1, input3]) => If(Const("]", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [TupleMapping(_0), input2]);
var ParameterReadonlyOptional = (input) => If(If(Ident(input), ([_0, input2]) => If(Const("?", input2), ([_1, input3]) => If(Const(":", input3), ([_2, input4]) => If(Const("readonly", input4), ([_3, input5]) => If(Type(input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [ParameterReadonlyOptionalMapping(_0), input2]);
var ParameterReadonly = (input) => If(If(Ident(input), ([_0, input2]) => If(Const(":", input2), ([_1, input3]) => If(Const("readonly", input3), ([_2, input4]) => If(Type(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [ParameterReadonlyMapping(_0), input2]);
var ParameterOptional = (input) => If(If(Ident(input), ([_0, input2]) => If(Const("?", input2), ([_1, input3]) => If(Const(":", input3), ([_2, input4]) => If(Type(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [ParameterOptionalMapping(_0), input2]);
var ParameterType = (input) => If(If(Ident(input), ([_0, input2]) => If(Const(":", input2), ([_1, input3]) => If(Type(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [ParameterTypeMapping(_0), input2]);
var ParameterBase = (input) => If(If(ParameterReadonlyOptional(input), ([_0, input2]) => [_0, input2], () => If(ParameterReadonly(input), ([_0, input2]) => [_0, input2], () => If(ParameterOptional(input), ([_0, input2]) => [_0, input2], () => If(ParameterType(input), ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [ParameterBaseMapping(_0), input2]);
var Parameter2 = (input) => If(If(If(Const("...", input), ([_0, input2]) => If(ParameterBase(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(ParameterBase(input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [ParameterMapping(_0), input2]);
var ParameterList_0 = (input, result = []) => If(If(Parameter2(input), ([_0, input2]) => If(Const(",", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => ParameterList_0(input2, [...result, _0]), () => [result, input]);
var ParameterList = (input) => If(If(ParameterList_0(input), ([_0, input2]) => If(If(If(Parameter2(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ParameterListMapping(_0), input2]);
var _Function_2 = (input) => If(If(Const("(", input), ([_0, input2]) => If(ParameterList(input2), ([_1, input3]) => If(Const(")", input3), ([_2, input4]) => If(Const("=>", input4), ([_3, input5]) => If(Type(input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [_Function_Mapping(_0), input2]);
var Constructor2 = (input) => If(If(Const("new", input), ([_0, input2]) => If(Const("(", input2), ([_1, input3]) => If(ParameterList(input3), ([_2, input4]) => If(Const(")", input4), ([_3, input5]) => If(Const("=>", input5), ([_4, input6]) => If(Type(input6), ([_5, input7]) => [[_0, _1, _2, _3, _4, _5], input7])))))), ([_0, input2]) => [ConstructorMapping(_0), input2]);
var MappedReadonly = (input) => If(If(If(Const("+", input), ([_0, input2]) => If(Const("readonly", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(Const("-", input), ([_0, input2]) => If(Const("readonly", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(Const("readonly", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [MappedReadonlyMapping(_0), input2]);
var MappedOptional = (input) => If(If(If(Const("+", input), ([_0, input2]) => If(Const("?", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(Const("-", input), ([_0, input2]) => If(Const("?", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(Const("?", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])))), ([_0, input2]) => [MappedOptionalMapping(_0), input2]);
var MappedAs = (input) => If(If(If(Const("as", input), ([_0, input2]) => If(Type(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [MappedAsMapping(_0), input2]);
var Mapped = (input) => If(If(Const("{", input), ([_0, input2]) => If(MappedReadonly(input2), ([_1, input3]) => If(Const("[", input3), ([_2, input4]) => If(Ident(input4), ([_3, input5]) => If(Const("in", input5), ([_4, input6]) => If(Type(input6), ([_5, input7]) => If(MappedAs(input7), ([_6, input8]) => If(Const("]", input8), ([_7, input9]) => If(MappedOptional(input9), ([_8, input10]) => If(Const(":", input10), ([_9, input11]) => If(Type(input11), ([_10, input12]) => If(OptionalSemiColon(input12), ([_11, input13]) => If(Const("}", input13), ([_12, input14]) => [[_0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12], input14]))))))))))))), ([_0, input2]) => [MappedMapping(_0), input2]);
var Reference = (input) => If(Ident(input), ([_0, input2]) => [ReferenceMapping(_0), input2]);
var Options = (input) => If(If(Const("Options", input), ([_0, input2]) => If(Const("<", input2), ([_1, input3]) => If(Type(input3), ([_2, input4]) => If(Const(",", input4), ([_3, input5]) => If(JsonObject(input5), ([_4, input6]) => If(Const(">", input6), ([_5, input7]) => [[_0, _1, _2, _3, _4, _5], input7])))))), ([_0, input2]) => [OptionsMapping(_0), input2]);
var JsonNumber = (input) => If(Number3(input), ([_0, input2]) => [JsonNumberMapping(_0), input2]);
var JsonBoolean = (input) => If(If(Const("true", input), ([_0, input2]) => [_0, input2], () => If(Const("false", input), ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [JsonBooleanMapping(_0), input2]);
var JsonString = (input) => If(String3(['"', "'"], input), ([_0, input2]) => [JsonStringMapping(_0), input2]);
var JsonNull = (input) => If(Const("null", input), ([_0, input2]) => [JsonNullMapping(_0), input2]);
var JsonProperty = (input) => If(If(PropertyKey(input), ([_0, input2]) => If(Const(":", input2), ([_1, input3]) => If(Json(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [JsonPropertyMapping(_0), input2]);
var JsonPropertyList_0 = (input, result = []) => If(If(JsonProperty(input), ([_0, input2]) => If(PropertyDelimiter(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => JsonPropertyList_0(input2, [...result, _0]), () => [result, input]);
var JsonPropertyList = (input) => If(If(JsonPropertyList_0(input), ([_0, input2]) => If(If(If(JsonProperty(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [JsonPropertyListMapping(_0), input2]);
var JsonObject = (input) => If(If(Const("{", input), ([_0, input2]) => If(JsonPropertyList(input2), ([_1, input3]) => If(Const("}", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [JsonObjectMapping(_0), input2]);
var JsonElementList_0 = (input, result = []) => If(If(Json(input), ([_0, input2]) => If(Const(",", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => JsonElementList_0(input2, [...result, _0]), () => [result, input]);
var JsonElementList = (input) => If(If(JsonElementList_0(input), ([_0, input2]) => If(If(If(Json(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [JsonElementListMapping(_0), input2]);
var JsonArray = (input) => If(If(Const("[", input), ([_0, input2]) => If(JsonElementList(input2), ([_1, input3]) => If(Const("]", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [JsonArrayMapping(_0), input2]);
var Json = (input) => If(If(JsonNumber(input), ([_0, input2]) => [_0, input2], () => If(JsonBoolean(input), ([_0, input2]) => [_0, input2], () => If(JsonString(input), ([_0, input2]) => [_0, input2], () => If(JsonNull(input), ([_0, input2]) => [_0, input2], () => If(JsonObject(input), ([_0, input2]) => [_0, input2], () => If(JsonArray(input), ([_0, input2]) => [_0, input2], () => [])))))), ([_0, input2]) => [JsonMapping(_0), input2]);
var PatternBigInt = (input) => If(Const("-?(?:0|[1-9][0-9]*)n", input), ([_0, input2]) => [PatternBigIntMapping(_0), input2]);
var PatternString = (input) => If(Const(".*", input), ([_0, input2]) => [PatternStringMapping(_0), input2]);
var PatternNumber = (input) => If(Const("-?(?:0|[1-9][0-9]*)(?:.[0-9]+)?", input), ([_0, input2]) => [PatternNumberMapping(_0), input2]);
var PatternInteger = (input) => If(Const("-?(?:0|[1-9][0-9]*)", input), ([_0, input2]) => [PatternIntegerMapping(_0), input2]);
var PatternNever = (input) => If(Const("(?!)", input), ([_0, input2]) => [PatternNeverMapping(_0), input2]);
var PatternText = (input) => If(Until_1(["-?(?:0|[1-9][0-9]*)n", ".*", "-?(?:0|[1-9][0-9]*)(?:.[0-9]+)?", "-?(?:0|[1-9][0-9]*)", "(?!)", "(", ")", "$", "|"], input), ([_0, input2]) => [PatternTextMapping(_0), input2]);
var PatternBase = (input) => If(If(PatternBigInt(input), ([_0, input2]) => [_0, input2], () => If(PatternString(input), ([_0, input2]) => [_0, input2], () => If(PatternNumber(input), ([_0, input2]) => [_0, input2], () => If(PatternInteger(input), ([_0, input2]) => [_0, input2], () => If(PatternNever(input), ([_0, input2]) => [_0, input2], () => If(PatternGroup(input), ([_0, input2]) => [_0, input2], () => If(PatternText(input), ([_0, input2]) => [_0, input2], () => []))))))), ([_0, input2]) => [PatternBaseMapping(_0), input2]);
var PatternGroup = (input) => If(If(Const("(", input), ([_0, input2]) => If(PatternBody(input2), ([_1, input3]) => If(Const(")", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [PatternGroupMapping(_0), input2]);
var PatternUnion = (input) => If(If(If(PatternTerm(input), ([_0, input2]) => If(Const("|", input2), ([_1, input3]) => If(PatternUnion(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [_0, input2], () => If(If(PatternTerm(input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => []))), ([_0, input2]) => [PatternUnionMapping(_0), input2]);
var PatternTerm = (input) => If(If(PatternBase(input), ([_0, input2]) => If(PatternBody(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [PatternTermMapping(_0), input2]);
var PatternBody = (input) => If(If(PatternUnion(input), ([_0, input2]) => [_0, input2], () => If(PatternTerm(input), ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [PatternBodyMapping(_0), input2]);
var Pattern = (input) => If(If(Const("^", input), ([_0, input2]) => If(PatternBody(input2), ([_1, input3]) => If(Const("$", input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [PatternMapping(_0), input2]);
var InterfaceDeclarationHeritageList_0 = (input, result = []) => If(If(Type(input), ([_0, input2]) => If(Const(",", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => InterfaceDeclarationHeritageList_0(input2, [...result, _0]), () => [result, input]);
var InterfaceDeclarationHeritageList = (input) => If(If(InterfaceDeclarationHeritageList_0(input), ([_0, input2]) => If(If(If(Type(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [InterfaceDeclarationHeritageListMapping(_0), input2]);
var InterfaceDeclarationHeritage = (input) => If(If(If(Const("extends", input), ([_0, input2]) => If(InterfaceDeclarationHeritageList(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [InterfaceDeclarationHeritageMapping(_0), input2]);
var InterfaceDeclarationGeneric = (input) => If(If(Const("interface", input), ([_0, input2]) => If(Ident(input2), ([_1, input3]) => If(GenericParameters(input3), ([_2, input4]) => If(InterfaceDeclarationHeritage(input4), ([_3, input5]) => If(Properties(input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [InterfaceDeclarationGenericMapping(_0), input2]);
var InterfaceDeclaration = (input) => If(If(Const("interface", input), ([_0, input2]) => If(Ident(input2), ([_1, input3]) => If(InterfaceDeclarationHeritage(input3), ([_2, input4]) => If(Properties(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [InterfaceDeclarationMapping(_0), input2]);
var TypeAliasDeclarationGeneric = (input) => If(If(Const("type", input), ([_0, input2]) => If(Ident(input2), ([_1, input3]) => If(GenericParameters(input3), ([_2, input4]) => If(Const("=", input4), ([_3, input5]) => If(Type(input5), ([_4, input6]) => [[_0, _1, _2, _3, _4], input6]))))), ([_0, input2]) => [TypeAliasDeclarationGenericMapping(_0), input2]);
var TypeAliasDeclaration = (input) => If(If(Const("type", input), ([_0, input2]) => If(Ident(input2), ([_1, input3]) => If(Const("=", input3), ([_2, input4]) => If(Type(input4), ([_3, input5]) => [[_0, _1, _2, _3], input5])))), ([_0, input2]) => [TypeAliasDeclarationMapping(_0), input2]);
var ExportKeyword = (input) => If(If(If(Const("export", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If([[], input], ([_0, input2]) => [_0, input2], () => [])), ([_0, input2]) => [ExportKeywordMapping(_0), input2]);
var ModuleDeclarationDelimiter = (input) => If(If(If(Const(";", input), ([_0, input2]) => If(Const("\n", input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [_0, input2], () => If(If(Const(";", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => If(If(Const("\n", input), ([_0, input2]) => [[_0], input2]), ([_0, input2]) => [_0, input2], () => []))), ([_0, input2]) => [ModuleDeclarationDelimiterMapping(_0), input2]);
var ModuleDeclarationList_0 = (input, result = []) => If(If(ModuleDeclaration(input), ([_0, input2]) => If(ModuleDeclarationDelimiter(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => ModuleDeclarationList_0(input2, [...result, _0]), () => [result, input]);
var ModuleDeclarationList = (input) => If(If(ModuleDeclarationList_0(input), ([_0, input2]) => If(If(If(ModuleDeclaration(input2), ([_02, input3]) => [[_02], input3]), ([_02, input3]) => [_02, input3], () => If([[], input2], ([_02, input3]) => [_02, input3], () => [])), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ModuleDeclarationListMapping(_0), input2]);
var ModuleDeclaration = (input) => If(If(ExportKeyword(input), ([_0, input2]) => If(If(InterfaceDeclarationGeneric(input2), ([_02, input3]) => [_02, input3], () => If(InterfaceDeclaration(input2), ([_02, input3]) => [_02, input3], () => If(TypeAliasDeclarationGeneric(input2), ([_02, input3]) => [_02, input3], () => If(TypeAliasDeclaration(input2), ([_02, input3]) => [_02, input3], () => [])))), ([_1, input3]) => If(OptionalSemiColon(input3), ([_2, input4]) => [[_0, _1, _2], input4]))), ([_0, input2]) => [ModuleDeclarationMapping(_0), input2]);
var Module = (input) => If(If(ModuleDeclaration(input), ([_0, input2]) => If(ModuleDeclarationList(input2), ([_1, input3]) => [[_0, _1], input3])), ([_0, input2]) => [ModuleMapping(_0), input2]);
var Script = (input) => If(If(Module(input), ([_0, input2]) => [_0, input2], () => If(GenericType(input), ([_0, input2]) => [_0, input2], () => If(Type(input), ([_0, input2]) => [_0, input2], () => []))), ([_0, input2]) => [ScriptMapping(_0), input2]);

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/patterns/template.mjs
function ParseTemplateIntoTypes(template) {
  const parsed = TemplateLiteralTypes(`\`${template}\``);
  const result = guard_exports.IsEqual(parsed.length, 2) ? parsed[0] : Unreachable();
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/template_literal/encode.mjs
function JoinString(input) {
  return input.join("|");
}
function UnwrapTemplateLiteralPattern(pattern) {
  return pattern.slice(1, pattern.length - 1);
}
function EncodeLiteral(value, right, pattern) {
  return EncodeTypes(right, `${pattern}${value}`);
}
function EncodeBigInt(right, pattern) {
  return EncodeTypes(right, `${pattern}${BigIntPattern}`);
}
function EncodeInteger(right, pattern) {
  return EncodeTypes(right, `${pattern}${IntegerPattern}`);
}
function EncodeNumber(right, pattern) {
  return EncodeTypes(right, `${pattern}${NumberPattern}`);
}
function EncodeBoolean(right, pattern) {
  return EncodeType(Union([Literal("false"), Literal("true")]), right, pattern);
}
function EncodeString(right, pattern) {
  return EncodeTypes(right, `${pattern}${StringPattern}`);
}
function EncodeTemplateLiteral(templatePattern, right, pattern) {
  return EncodeTypes(right, `${pattern}${UnwrapTemplateLiteralPattern(templatePattern)}`);
}
function EncodeTemplateLiteralDeferred(types, right, pattern) {
  const templateLiteral = TemplateLiteralAction(types, {});
  const result = EncodeType(templateLiteral, right, pattern);
  return result;
}
function EncodeEnum(types, right, pattern) {
  const variants = EnumValuesToVariants(types);
  return EncodeUnion(variants, right, pattern);
}
function EncodeUnion(types, right, pattern, result = []) {
  return guard_exports.TakeLeft(types, (head, tail) => EncodeUnion(tail, right, pattern, [...result, EncodeType(head, [], "")]), () => EncodeTypes(right, `${pattern}(${JoinString(result)})`));
}
function EncodeType(type, right, pattern) {
  return IsEnum(type) ? EncodeEnum(type.enum, right, pattern) : IsInteger2(type) ? EncodeInteger(right, pattern) : IsLiteral(type) ? EncodeLiteral(type.const, right, pattern) : IsBigInt2(type) ? EncodeBigInt(right, pattern) : IsBoolean3(type) ? EncodeBoolean(right, pattern) : IsNumber3(type) ? EncodeNumber(right, pattern) : IsString3(type) ? EncodeString(right, pattern) : IsTemplateLiteral(type) ? EncodeTemplateLiteral(type.pattern, right, pattern) : IsTemplateLiteralDeferred(type) ? EncodeTemplateLiteralDeferred(type.parameters[0], right, pattern) : IsUnion(type) ? EncodeUnion(type.anyOf, right, pattern) : NeverPattern;
}
function EncodeTypes(types, pattern) {
  return guard_exports.TakeLeft(types, (left, right) => EncodeType(left, right, pattern), () => pattern);
}
function EncodePattern(types) {
  const encoded = EncodeTypes(types, "");
  const result = `^${encoded}$`;
  return result;
}
function TemplateLiteralEncode(types) {
  const pattern = EncodePattern(types);
  const result = TemplateLiteralCreate(pattern);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/template_literal/instantiate.mjs
function TemplateLiteralAction(types, options) {
  const result = CanInstantiate(types) ? memory_exports.Update(TemplateLiteralEncode(types), {}, options) : TemplateLiteralDeferred(types, options);
  return result;
}
function TemplateLiteralInstantiate(context, state, types, options) {
  const instantiatedTypes = InstantiateTypes(context, state, types);
  return TemplateLiteralAction(instantiatedTypes, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/template_literal.mjs
function TemplateLiteralDeferred(types, options = {}) {
  return Deferred("TemplateLiteral", [types], options);
}
function IsTemplateLiteralDeferred(value) {
  return IsSchema(value) && guard_exports.HasPropertyKey(value, "action") && guard_exports.IsEqual(value.action, "TemplateLiteral");
}
function TemplateLiteralFromTypes(types) {
  return TemplateLiteralAction(types, {});
}
function TemplateLiteralFromString(template) {
  const types = ParseTemplateIntoTypes(template);
  return TemplateLiteralFromTypes(types);
}
function TemplateLiteral2(input, options = {}) {
  const type = guard_exports.IsString(input) ? TemplateLiteralFromString(input) : TemplateLiteralFromTypes(input);
  return memory_exports.Update(type, {}, options);
}
function IsTemplateLiteral(value) {
  return IsKind(value, "TemplateLiteral");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/result.mjs
var result_exports = {};
__export(result_exports, {
  ExtendsFalse: () => ExtendsFalse,
  ExtendsTrue: () => ExtendsTrue,
  ExtendsUnion: () => ExtendsUnion,
  IsExtendsFalse: () => IsExtendsFalse,
  IsExtendsTrue: () => IsExtendsTrue,
  IsExtendsTrueLike: () => IsExtendsTrueLike,
  IsExtendsUnion: () => IsExtendsUnion,
  Match: () => Match3
});
function ExtendsUnion(inferred) {
  return memory_exports.Create({ ["~kind"]: "ExtendsUnion" }, { inferred });
}
function IsExtendsUnion(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.HasPropertyKey(value, "inferred") && guard_exports.IsEqual(value["~kind"], "ExtendsUnion") && guard_exports.IsObject(value.inferred);
}
function ExtendsTrue(inferred) {
  return memory_exports.Create({ ["~kind"]: "ExtendsTrue" }, { inferred });
}
function IsExtendsTrue(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.HasPropertyKey(value, "inferred") && guard_exports.IsEqual(value["~kind"], "ExtendsTrue") && guard_exports.IsObject(value.inferred);
}
function ExtendsFalse() {
  return memory_exports.Create({ ["~kind"]: "ExtendsFalse" }, {});
}
function IsExtendsFalse(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.IsEqual(value["~kind"], "ExtendsFalse");
}
function IsExtendsTrueLike(value) {
  return IsExtendsUnion(value) || IsExtendsTrue(value);
}
function Match3(result, true_, false_) {
  return IsExtendsTrueLike(result) ? true_(result.inferred) : false_();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/extends_right.mjs
function ExtendsRightInfer(inferred, name, left, right) {
  return Match3(ExtendsLeft(inferred, left, right), (checkInferred) => ExtendsTrue(memory_exports.Assign(memory_exports.Assign(inferred, checkInferred), { [name]: left })), () => ExtendsFalse());
}
function ExtendsRightAny(inferred, _left) {
  return ExtendsTrue(inferred);
}
function ExtendsRightEnum(inferred, left, right) {
  const union = EnumValuesToUnion(right);
  return ExtendsLeft(inferred, left, union);
}
function ExtendsRightIntersect(inferred, left, right) {
  return guard_exports.TakeLeft(right, (head, tail) => Match3(ExtendsLeft(inferred, left, head), (inferred2) => ExtendsRightIntersect(inferred2, left, tail), () => ExtendsFalse()), () => ExtendsTrue(inferred));
}
function ExtendsRightTemplateLiteral(inferred, left, right) {
  const decoded = TemplateLiteralDecode(right);
  return ExtendsLeft(inferred, left, decoded);
}
function ExtendsRightUnion(inferred, left, right) {
  return guard_exports.TakeLeft(right, (head, tail) => Match3(ExtendsLeft(inferred, left, head), (inferred2) => ExtendsTrue(inferred2), () => ExtendsRightUnion(inferred, left, tail)), () => ExtendsFalse());
}
function ExtendsRight(inferred, left, right) {
  return IsAny(right) ? ExtendsRightAny(inferred, left) : IsEnum(right) ? ExtendsRightEnum(inferred, left, right.enum) : IsInfer(right) ? ExtendsRightInfer(inferred, right.name, left, right.extends) : IsIntersect(right) ? ExtendsRightIntersect(inferred, left, right.allOf) : IsTemplateLiteral(right) ? ExtendsRightTemplateLiteral(inferred, left, right.pattern) : IsUnion(right) ? ExtendsRightUnion(inferred, left, right.anyOf) : IsUnknown(right) ? ExtendsTrue(inferred) : ExtendsFalse();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/any.mjs
function ExtendsAny(inferred, left, right) {
  return IsInfer(right) ? ExtendsRight(inferred, left, right) : IsAny(right) ? ExtendsTrue(inferred) : IsUnknown(right) ? ExtendsTrue(inferred) : ExtendsUnion(inferred);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/array.mjs
function ExtendsImmutable(left, right) {
  const isImmutableLeft = IsImmutable(left);
  const isImmutableRight = IsImmutable(right);
  return isImmutableLeft && isImmutableRight ? true : !isImmutableLeft && isImmutableRight ? true : isImmutableLeft && !isImmutableRight ? false : true;
}
function ExtendsArray(inferred, arrayLeft, left, right) {
  return IsArray2(right) ? ExtendsImmutable(arrayLeft, right) ? ExtendsLeft(inferred, left, right.items) : ExtendsFalse() : ExtendsRight(inferred, arrayLeft, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/async_iterator.mjs
function ExtendsAsyncIterator(inferred, left, right) {
  return IsAsyncIterator2(right) ? ExtendsLeft(inferred, left, right.iteratorItems) : ExtendsRight(inferred, AsyncIterator(left), right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/bigint.mjs
function ExtendsBigInt(inferred, left, right) {
  return IsBigInt2(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/boolean.mjs
function ExtendsBoolean(inferred, left, right) {
  return IsBoolean3(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/parameters.mjs
function ParameterCompare(inferred, left, leftRest, right, rightRest) {
  const checkLeft = IsInfer(right) ? left : right;
  const checkRight = IsInfer(right) ? right : left;
  const isLeftOptional = IsOptional(left);
  const isRightOptional = IsOptional(right);
  return !isLeftOptional && isRightOptional ? ExtendsFalse() : Match3(ExtendsLeft(inferred, checkLeft, checkRight), (inferred2) => ExtendsParameters(inferred2, leftRest, rightRest), () => ExtendsFalse());
}
function ParameterRight(inferred, left, leftRest, rightRest) {
  return guard_exports.TakeLeft(rightRest, (head, tail) => ParameterCompare(inferred, left, leftRest, head, tail), () => IsOptional(left) ? ExtendsTrue(inferred) : ExtendsFalse());
}
function ParametersLeft(inferred, left, rightRest) {
  return guard_exports.TakeLeft(left, (head, tail) => ParameterRight(inferred, head, tail, rightRest), () => ExtendsTrue(inferred));
}
function ExtendsParameters(inferred, left, right) {
  return ParametersLeft(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/return_type.mjs
function ExtendsReturnType(inferred, left, right) {
  return IsVoid(right) ? ExtendsTrue(inferred) : ExtendsLeft(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/constructor.mjs
function ExtendsConstructor(inferred, parameters, returnType, right) {
  return IsAny(right) ? ExtendsTrue(inferred) : IsUnknown(right) ? ExtendsTrue(inferred) : IsConstructor2(right) ? Match3(ExtendsParameters(inferred, parameters, right["parameters"]), (inferred2) => ExtendsReturnType(inferred2, returnType, right["instanceType"]), () => ExtendsFalse()) : ExtendsFalse();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/enum.mjs
function ExtendsEnum(inferred, left, right) {
  return ExtendsLeft(inferred, EnumToUnion(left), right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/function.mjs
function ExtendsFunction(inferred, parameters, returnType, right) {
  return IsAny(right) ? ExtendsTrue(inferred) : IsUnknown(right) ? ExtendsTrue(inferred) : IsFunction2(right) ? Match3(ExtendsParameters(inferred, parameters, right["parameters"]), (inferred2) => ExtendsReturnType(inferred2, returnType, right["returnType"]), () => ExtendsFalse()) : ExtendsFalse();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/integer.mjs
function ExtendsInteger(inferred, left, right) {
  return IsInteger2(right) ? ExtendsTrue(inferred) : IsNumber3(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/intersect.mjs
function ExtendsIntersect(inferred, left, right) {
  const evaluated = EvaluateIntersect(left);
  return ExtendsLeft(inferred, evaluated, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/iterator.mjs
function ExtendsIterator(inferred, left, right) {
  return IsIterator2(right) ? ExtendsLeft(inferred, left, right.iteratorItems) : ExtendsRight(inferred, Iterator(left), right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/literal.mjs
function ExtendsLiteralValue(inferred, left, right) {
  return left === right ? ExtendsTrue(inferred) : ExtendsFalse();
}
function ExtendsLiteralBigInt(inferred, left, right) {
  return IsLiteral(right) ? ExtendsLiteralValue(inferred, left, right.const) : IsBigInt2(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, Literal(left), right);
}
function ExtendsLiteralBoolean(inferred, left, right) {
  return IsLiteral(right) ? ExtendsLiteralValue(inferred, left, right.const) : IsBoolean3(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, Literal(left), right);
}
function ExtendsLiteralNumber(inferred, left, right) {
  return IsLiteral(right) ? ExtendsLiteralValue(inferred, left, right.const) : IsNumber3(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, Literal(left), right);
}
function ExtendsLiteralString(inferred, left, right) {
  return IsLiteral(right) ? ExtendsLiteralValue(inferred, left, right.const) : IsString3(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, Literal(left), right);
}
function ExtendsLiteral(inferred, left, right) {
  return guard_exports.IsBigInt(left.const) ? ExtendsLiteralBigInt(inferred, left.const, right) : guard_exports.IsBoolean(left.const) ? ExtendsLiteralBoolean(inferred, left.const, right) : guard_exports.IsNumber(left.const) ? ExtendsLiteralNumber(inferred, left.const, right) : guard_exports.IsString(left.const) ? ExtendsLiteralString(inferred, left.const, right) : Unreachable();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/never.mjs
function ExtendsNever(inferred, left, right) {
  return IsInfer(right) ? ExtendsRight(inferred, left, right) : ExtendsTrue(inferred);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/null.mjs
function ExtendsNull(inferred, left, right) {
  return IsNull2(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/number.mjs
function ExtendsNumber(inferred, left, right) {
  return IsNumber3(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/object.mjs
function ExtendsPropertyOptional(inferred, left, right) {
  return IsOptional(left) ? IsOptional(right) ? ExtendsTrue(inferred) : ExtendsFalse() : ExtendsTrue(inferred);
}
function ExtendsProperty(inferred, left, right) {
  return (
    // Right TInfer<TNever> is TExtendsFalse
    IsInfer(right) && IsNever(right.extends) ? ExtendsFalse() : Match3(ExtendsLeft(inferred, left, right), (inferred2) => ExtendsPropertyOptional(inferred2, left, right), () => ExtendsFalse())
  );
}
function ExtractInferredProperties(keys, properties) {
  return keys.reduce((result, key) => {
    return key in properties ? IsExtendsTrueLike(properties[key]) ? { ...result, ...properties[key].inferred } : Unreachable() : Unreachable();
  }, {});
}
function ExtendsPropertiesComparer(inferred, left, right) {
  const properties = {};
  for (const rightKey of guard_exports.Keys(right)) {
    properties[rightKey] = rightKey in left ? ExtendsProperty({}, left[rightKey], right[rightKey]) : IsOptional(right[rightKey]) ? IsInfer(right[rightKey]) ? ExtendsTrue(memory_exports.Assign(inferred, { [right[rightKey].name]: right[rightKey].extends })) : ExtendsTrue(inferred) : ExtendsFalse();
  }
  const checked = guard_exports.Values(properties).every((result) => IsExtendsTrueLike(result));
  const extracted = checked ? ExtractInferredProperties(guard_exports.Keys(properties), properties) : {};
  return checked ? ExtendsTrue(extracted) : ExtendsFalse();
}
function ExtendsProperties(inferred, left, right) {
  const compared = ExtendsPropertiesComparer(inferred, left, right);
  return IsExtendsTrueLike(compared) ? ExtendsTrue(memory_exports.Assign(inferred, compared.inferred)) : ExtendsFalse();
}
function ExtendsObjectToObject(inferred, left, right) {
  return ExtendsProperties(inferred, left, right);
}
function ExtendsObject(inferred, left, right) {
  return IsObject2(right) ? ExtendsObjectToObject(inferred, left, right.properties) : ExtendsRight(inferred, _Object_(left), right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/promise.mjs
function ExtendsPromise(inferred, left, right) {
  return IsPromise(right) ? ExtendsLeft(inferred, left, right.item) : ExtendsRight(inferred, _Promise_(left), right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/string.mjs
function ExtendsString(inferred, left, right) {
  return IsString3(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/symbol.mjs
function ExtendsSymbol(inferred, left, right) {
  return IsSymbol2(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/template_literal.mjs
function ExtendsTemplateLiteral(inferred, left, right) {
  const decoded = TemplateLiteralDecode(left);
  return ExtendsLeft(inferred, decoded, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/inference.mjs
function Inferrable(name, type) {
  return memory_exports.Create({ "~kind": "Inferrable" }, { name, type }, {});
}
function IsInferable(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "~kind") && guard_exports.HasPropertyKey(value, "name") && guard_exports.HasPropertyKey(value, "type") && guard_exports.IsEqual(value["~kind"], "Inferrable") && guard_exports.IsString(value.name) && guard_exports.IsObject(value.type);
}
function TryRestInferable(type) {
  return IsRest(type) ? IsInfer(type.items) ? IsArray2(type.items.extends) ? Inferrable(type.items.name, type.items.extends.items) : IsUnknown(type.items.extends) ? Inferrable(type.items.name, type.items.extends) : void 0 : Unreachable() : void 0;
}
function TryInferable(type) {
  return IsInfer(type) ? Inferrable(type.name, type.extends) : void 0;
}
function TryInferResults(rest, right, result = []) {
  return guard_exports.TakeLeft(rest, (head, tail) => Match3(ExtendsLeft({}, head, right), () => TryInferResults(tail, right, [...result, head]), () => void 0), () => result);
}
function InferTupleResult(inferred, name, left, right) {
  const results = TryInferResults(left, right);
  return guard_exports.IsArray(results) ? ExtendsTrue(memory_exports.Assign(inferred, { [name]: Tuple(results) })) : ExtendsFalse();
}
function InferUnionResult(inferred, name, left, right) {
  const results = TryInferResults(left, right);
  return guard_exports.IsArray(results) ? ExtendsTrue(memory_exports.Assign(inferred, { [name]: Union(results) })) : ExtendsFalse();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/tuple.mjs
function Reverse(types) {
  return [...types].reverse();
}
function ApplyReverse(types, reversed) {
  return reversed ? Reverse(types) : types;
}
function Reversed(types) {
  const first = types.length > 0 ? types[0] : void 0;
  const inferrable = IsSchema(first) ? TryRestInferable(first) : void 0;
  return IsSchema(inferrable);
}
function ElementsCompare(inferred, reversed, left, leftRest, right, rightRest) {
  return Match3(ExtendsLeft(inferred, left, right), (checkInferred) => Elements(checkInferred, reversed, leftRest, rightRest), () => ExtendsFalse());
}
function ElementsLeft(inferred, reversed, leftRest, right, rightRest) {
  const inferable = TryRestInferable(right);
  return (
    // Rest Inferrable Right Means we delegate to TInferTupleResult to Generate a Result
    IsInferable(inferable) ? InferTupleResult(inferred, inferable["name"], ApplyReverse(leftRest, reversed), inferable["type"]) : guard_exports.TakeLeft(leftRest, (head, tail) => ElementsCompare(inferred, reversed, head, tail, right, rightRest), () => ExtendsFalse())
  );
}
function ElementsRight(inferred, reversed, leftRest, rightRest) {
  return guard_exports.TakeLeft(rightRest, (head, tail) => ElementsLeft(inferred, reversed, leftRest, head, tail), () => guard_exports.IsEqual(leftRest.length, 0) ? ExtendsTrue(inferred) : ExtendsFalse());
}
function Elements(inferred, reversed, leftRest, rightRest) {
  return ElementsRight(inferred, reversed, leftRest, rightRest);
}
function ExtendsTupleToTuple(inferred, left, right) {
  const instantiatedRight = InstantiateElements(inferred, { callstack: [] }, right);
  const reversed = Reversed(instantiatedRight);
  return Elements(inferred, reversed, ApplyReverse(left, reversed), ApplyReverse(instantiatedRight, reversed));
}
function ExtendsTupleToArray(inferred, left, right) {
  const inferrable = TryInferable(right);
  return IsInferable(inferrable) ? InferUnionResult(inferred, inferrable["name"], left, inferrable["type"]) : guard_exports.TakeLeft(left, (head, tail) => Match3(ExtendsLeft(inferred, head, right), (inferred2) => ExtendsTupleToArray(inferred2, tail, right), () => ExtendsFalse()), () => ExtendsTrue(inferred));
}
function ExtendsTuple(inferred, left, right) {
  const instantiatedLeft = InstantiateElements(inferred, { callstack: [] }, left);
  return IsTuple(right) ? ExtendsTupleToTuple(inferred, instantiatedLeft, right.items) : IsArray2(right) ? ExtendsTupleToArray(inferred, instantiatedLeft, right.items) : ExtendsRight(inferred, Tuple(instantiatedLeft), right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/undefined.mjs
function ExtendsUndefined(inferred, left, right) {
  return IsVoid(right) ? ExtendsTrue(inferred) : IsUndefined2(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/union.mjs
function ExtendsUnionSome(inferred, type, unionTypes) {
  return guard_exports.TakeLeft(unionTypes, (head, tail) => Match3(ExtendsLeft(inferred, type, head), (inferred2) => ExtendsTrue(inferred2), () => ExtendsUnionSome(inferred, type, tail)), () => ExtendsFalse());
}
function ExtendsUnionLeft(inferred, left, right) {
  return guard_exports.TakeLeft(left, (head, tail) => Match3(ExtendsUnionSome(inferred, head, right), (inferred2) => ExtendsUnionLeft(inferred2, tail, right), () => ExtendsFalse()), () => ExtendsTrue(inferred));
}
function ExtendsUnion2(inferred, left, right) {
  const inferrable = TryInferable(right);
  return IsInferable(inferrable) ? InferUnionResult(inferred, inferrable.name, left, inferrable.type) : IsUnion(right) ? ExtendsUnionLeft(inferred, left, right.anyOf) : ExtendsUnionLeft(inferred, left, [right]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/unknown.mjs
function ExtendsUnknown(inferred, left, right) {
  return IsInfer(right) ? ExtendsRight(inferred, left, right) : IsAny(right) ? ExtendsTrue(inferred) : IsUnknown(right) ? ExtendsTrue(inferred) : ExtendsFalse();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/void.mjs
function ExtendsVoid(inferred, left, right) {
  return IsVoid(right) ? ExtendsTrue(inferred) : ExtendsRight(inferred, left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/extends_left.mjs
function ExtendsLeft(inferred, left, right) {
  return IsAny(left) ? ExtendsAny(inferred, left, right) : IsArray2(left) ? ExtendsArray(inferred, left, left.items, right) : IsAsyncIterator2(left) ? ExtendsAsyncIterator(inferred, left.iteratorItems, right) : IsBigInt2(left) ? ExtendsBigInt(inferred, left, right) : IsBoolean3(left) ? ExtendsBoolean(inferred, left, right) : IsConstructor2(left) ? ExtendsConstructor(inferred, left.parameters, left.instanceType, right) : IsEnum(left) ? ExtendsEnum(inferred, left, right) : IsFunction2(left) ? ExtendsFunction(inferred, left.parameters, left.returnType, right) : IsInteger2(left) ? ExtendsInteger(inferred, left, right) : IsIntersect(left) ? ExtendsIntersect(inferred, left.allOf, right) : IsIterator2(left) ? ExtendsIterator(inferred, left.iteratorItems, right) : IsLiteral(left) ? ExtendsLiteral(inferred, left, right) : IsNever(left) ? ExtendsNever(inferred, left, right) : IsNull2(left) ? ExtendsNull(inferred, left, right) : IsNumber3(left) ? ExtendsNumber(inferred, left, right) : IsObject2(left) ? ExtendsObject(inferred, left.properties, right) : IsPromise(left) ? ExtendsPromise(inferred, left.item, right) : IsString3(left) ? ExtendsString(inferred, left, right) : IsSymbol2(left) ? ExtendsSymbol(inferred, left, right) : IsTemplateLiteral(left) ? ExtendsTemplateLiteral(inferred, left.pattern, right) : IsTuple(left) ? ExtendsTuple(inferred, left.items, right) : IsUndefined2(left) ? ExtendsUndefined(inferred, left, right) : IsUnion(left) ? ExtendsUnion2(inferred, left.anyOf, right) : IsUnknown(left) ? ExtendsUnknown(inferred, left, right) : IsVoid(left) ? ExtendsVoid(inferred, left, right) : ExtendsFalse();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/interface/instantiate.mjs
function InterfaceOperation(heritage, properties) {
  const result = EvaluateIntersect([...heritage, _Object_(properties)]);
  return result;
}
function InterfaceAction(heritage, properties, options) {
  const result = CanInstantiate(heritage) ? memory_exports.Update(InterfaceOperation(heritage, properties), {}, options) : InterfaceDeferred(heritage, properties, options);
  return result;
}
function InterfaceInstantiate(context, state, heritage, properties, options) {
  const instantiatedHeritage = InstantiateTypes(context, state, heritage);
  const instantiatedProperties = InstantiateProperties(context, state, properties);
  return InterfaceAction(instantiatedHeritage, instantiatedProperties, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/interface.mjs
function InterfaceDeferred(heritage, properties, options = {}) {
  return Deferred("Interface", [heritage, properties], options);
}
function IsInterfaceDeferred(value) {
  return IsSchema(value) && guard_exports.HasPropertyKey(value, "action") && guard_exports.IsEqual(value.action, "Interface");
}
function Interface(heritage, properties, options = {}) {
  return InterfaceAction(heritage, properties, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/cyclic/check.mjs
function FromRef(stack, context, ref) {
  return stack.includes(ref) ? true : FromType3([...stack, ref], context, context[ref]);
}
function FromProperties(stack, context, properties) {
  const types = PropertyValues(properties);
  return FromTypes2(stack, context, types);
}
function FromTypes2(stack, context, types) {
  return guard_exports.TakeLeft(types, (left, right) => FromType3(stack, context, left) ? true : FromTypes2(stack, context, right), () => false);
}
function FromType3(stack, context, type) {
  return IsRef(type) ? FromRef(stack, context, type.$ref) : IsArray2(type) ? FromType3(stack, context, type.items) : IsAsyncIterator2(type) ? FromType3(stack, context, type.iteratorItems) : IsConstructor2(type) ? FromTypes2(stack, context, [...type.parameters, type.instanceType]) : IsFunction2(type) ? FromTypes2(stack, context, [...type.parameters, type.returnType]) : IsInterfaceDeferred(type) ? FromProperties(stack, context, type.parameters[1]) : IsIntersect(type) ? FromTypes2(stack, context, type.allOf) : IsIterator2(type) ? FromType3(stack, context, type.iteratorItems) : IsObject2(type) ? FromProperties(stack, context, type.properties) : IsPromise(type) ? FromType3(stack, context, type.item) : IsUnion(type) ? FromTypes2(stack, context, type.anyOf) : IsTuple(type) ? FromTypes2(stack, context, type.items) : IsRecord(type) ? FromType3(stack, context, RecordValue(type)) : false;
}
function CyclicCheck(stack, context, type) {
  const result = FromType3(stack, context, type);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/cyclic/candidates.mjs
function ResolveCandidateKeys(context, keys) {
  return keys.reduce((result, left) => {
    return left in context ? CyclicCheck([left], context, context[left]) ? [...result, left] : result : Unreachable();
  }, []);
}
function CyclicCandidates(context) {
  const keys = PropertyKeys(context);
  const result = ResolveCandidateKeys(context, keys);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/cyclic/dependencies.mjs
function FromRef2(context, ref, result) {
  return result.includes(ref) ? result : ref in context ? FromType4(context, context[ref], [...result, ref]) : Unreachable();
}
function FromProperties2(context, properties, result) {
  const types = PropertyValues(properties);
  return FromTypes3(context, types, result);
}
function FromTypes3(context, types, result) {
  return types.reduce((result2, left) => {
    return FromType4(context, left, result2);
  }, result);
}
function FromType4(context, type, result) {
  return IsRef(type) ? FromRef2(context, type.$ref, result) : IsArray2(type) ? FromType4(context, type.items, result) : IsAsyncIterator2(type) ? FromType4(context, type.iteratorItems, result) : IsConstructor2(type) ? FromTypes3(context, [...type.parameters, type.instanceType], result) : IsFunction2(type) ? FromTypes3(context, [...type.parameters, type.returnType], result) : IsInterfaceDeferred(type) ? FromProperties2(context, type.parameters[1], result) : IsIntersect(type) ? FromTypes3(context, type.allOf, result) : IsIterator2(type) ? FromType4(context, type.iteratorItems, result) : IsObject2(type) ? FromProperties2(context, type.properties, result) : IsPromise(type) ? FromType4(context, type.item, result) : IsUnion(type) ? FromTypes3(context, type.anyOf, result) : IsTuple(type) ? FromTypes3(context, type.items, result) : IsRecord(type) ? FromType4(context, RecordValue(type), result) : result;
}
function CyclicDependencies(context, key, type) {
  const result = FromType4(context, type, [key]);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/cyclic/extends.mjs
function FromRef3(_ref) {
  return Any();
}
function FromProperties3(properties) {
  return guard_exports.Keys(properties).reduce((result, key) => {
    return { ...result, [key]: FromType5(properties[key]) };
  }, {});
}
function FromTypes4(types) {
  return types.reduce((result, left) => {
    return [...result, FromType5(left)];
  }, []);
}
function FromType5(type) {
  return IsRef(type) ? FromRef3(type.$ref) : IsArray2(type) ? _Array_(FromType5(type.items), ArrayOptions(type)) : IsAsyncIterator2(type) ? AsyncIterator(FromType5(type.iteratorItems)) : IsConstructor2(type) ? Constructor(FromTypes4(type.parameters), FromType5(type.instanceType)) : IsFunction2(type) ? _Function_(FromTypes4(type.parameters), FromType5(type.returnType)) : IsIntersect(type) ? Intersect(FromTypes4(type.allOf)) : IsIterator2(type) ? Iterator(FromType5(type.iteratorItems)) : IsObject2(type) ? _Object_(FromProperties3(type.properties)) : IsPromise(type) ? _Promise_(FromType5(type.item)) : IsRecord(type) ? Record(RecordKey(type), FromType5(RecordValue(type))) : IsUnion(type) ? Union(FromTypes4(type.anyOf)) : IsTuple(type) ? Tuple(FromTypes4(type.items)) : type;
}
function CyclicAnyFromParameters(defs, ref) {
  return ref in defs ? FromType5(defs[ref]) : Unknown();
}
function CyclicExtends(type) {
  return CyclicAnyFromParameters(type.$defs, type.$ref);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/cyclic/instantiate.mjs
function CyclicInterface(context, heritage, properties) {
  const instantiatedHeritage = InstantiateTypes(context, { callstack: [] }, heritage);
  const instantiatedProperties = InstantiateProperties({}, { callstack: [] }, properties);
  const evaluatedInterface = EvaluateIntersect([...instantiatedHeritage, _Object_(instantiatedProperties)]);
  return evaluatedInterface;
}
function CyclicDefinitions(context, dependencies) {
  const keys = guard_exports.Keys(context).filter((key) => dependencies.includes(key));
  return keys.reduce((result, key) => {
    const type = context[key];
    const instantiatedType = IsInterfaceDeferred(type) ? CyclicInterface(context, type.parameters[0], type.parameters[1]) : type;
    return { ...result, [key]: instantiatedType };
  }, {});
}
function InstantiateCyclic(context, ref, type) {
  const dependencies = CyclicDependencies(context, ref, type);
  const definitions = CyclicDefinitions(context, dependencies);
  const result = Cyclic(definitions, ref);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/cyclic/target.mjs
function Resolve(defs, ref) {
  return ref in defs ? IsRef(defs[ref]) ? Resolve(defs, defs[ref].$ref) : defs[ref] : Never();
}
function CyclicTarget(defs, ref) {
  const result = Resolve(defs, ref);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/extends/extends.mjs
function Canonical(type) {
  return IsCyclic(type) ? CyclicExtends(type) : IsUnsafe(type) ? Unknown() : type;
}
function Extends2(inferred, left, right) {
  const canonicalLeft = Canonical(left);
  const canonicalRight = Canonical(right);
  return ExtendsLeft(inferred, canonicalLeft, canonicalRight);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/compare.mjs
var ResultEqual = "equal";
var ResultDisjoint = "disjoint";
var ResultLeftInside = "left-inside";
var ResultRightInside = "right-inside";
function Compare(left, right) {
  const extendsCheck = [
    IsUnknown(left) ? result_exports.ExtendsFalse() : Extends2({}, left, right),
    IsUnknown(left) ? result_exports.ExtendsTrue({}) : Extends2({}, right, left)
  ];
  return result_exports.IsExtendsTrueLike(extendsCheck[0]) && result_exports.IsExtendsTrueLike(extendsCheck[1]) ? ResultEqual : result_exports.IsExtendsTrueLike(extendsCheck[0]) && result_exports.IsExtendsFalse(extendsCheck[1]) ? ResultLeftInside : result_exports.IsExtendsFalse(extendsCheck[0]) && result_exports.IsExtendsTrueLike(extendsCheck[1]) ? ResultRightInside : ResultDisjoint;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/broaden.mjs
function BroadFilter(type, types) {
  return types.filter((left) => {
    return Compare(type, left) === ResultRightInside ? false : true;
  });
}
function IsBroadestType(type, types) {
  const result = types.some((left) => {
    const result2 = Compare(type, left);
    return guard_exports.IsEqual(result2, ResultLeftInside) || guard_exports.IsEqual(result2, ResultEqual);
  });
  return guard_exports.IsEqual(result, false);
}
function BroadenType(type, types) {
  const evaluated = EvaluateType(type);
  return IsAny(evaluated) ? [evaluated] : IsBroadestType(evaluated, types) ? [...BroadFilter(evaluated, types), evaluated] : types;
}
function BroadenTypes(types) {
  return types.reduce((result, left) => {
    return IsObject2(left) ? [...result, left] : (
      // push
      IsNever(left) ? result : (
        // ignore
        BroadenType(left, result)
      )
    );
  }, []);
}
function Broaden(types) {
  const broadened = BroadenTypes(types);
  const flattened = Flatten(broadened);
  const result = flattened.length === 0 ? Never() : flattened.length === 1 ? flattened[0] : Union(flattened);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/evaluate/instantiate.mjs
function EvaluateAction(type, options) {
  const result = memory_exports.Update(EvaluateType(type), {}, options);
  return result;
}
function EvaluateInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return EvaluateAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/call/distribute_arguments.mjs
function CollectDistributionNames(expression, result = []) {
  return (
    // Conditional
    IsDeferred(expression) && guard_exports.IsEqual(expression.action, "Conditional") ? IsRef(expression.parameters[0]) ? CollectDistributionNames(expression.parameters[2], CollectDistributionNames(expression.parameters[3], [...result, expression.parameters[0]["$ref"]])) : CollectDistributionNames(expression.parameters[2], CollectDistributionNames(expression.parameters[3], result)) : IsDeferred(expression) && guard_exports.IsEqual(expression.action, "Mapped") ? IsDeferred(expression.parameters[1]) && guard_exports.IsEqual(expression.parameters[1].action, "KeyOf") && IsRef(expression.parameters[1].parameters[0]) ? [...result, expression.parameters[1].parameters[0]["$ref"]] : result : result
  );
}
function BuildDistributionArray(parameters, names) {
  return parameters.reduce((result, left) => [...result, names.includes(left.name)], []);
}
function ZipDistributionArray(arguments_, distributionArray, result = []) {
  return guard_exports.TakeLeft(arguments_, (argumentLeft, argumentRight) => guard_exports.TakeLeft(distributionArray, (booleanLeft, booleanRight) => ZipDistributionArray(argumentRight, booleanRight, [...result, [booleanLeft, argumentLeft]]), () => result), () => result);
}
function Expand(type) {
  return IsUnion(type) ? [...type.anyOf] : [type];
}
function Append(current, type) {
  return current.reduce((result, left) => [...result, [...left, type]], []);
}
function Cross(current, variants) {
  return variants.reduce((result, left) => {
    return [...result, ...Append(current, left)];
  }, []);
}
function Distribute2(zipped) {
  return zipped.reduce((result, left) => {
    return guard_exports.IsEqual(left[0], true) ? Cross(result, Expand(left[1])) : Cross(result, [left[1]]);
  }, [[]]);
}
function DistributeArguments(parameters, arguments_, expression) {
  const distributionNames = CollectDistributionNames(expression);
  const distributionArray = BuildDistributionArray(parameters, distributionNames);
  const zippedArguments = ZipDistributionArray(arguments_, distributionArray);
  return IsDeferred(expression) && guard_exports.IsEqual(expression.action, "Conditional") ? Distribute2(zippedArguments) : IsDeferred(expression) && guard_exports.IsEqual(expression.action, "Mapped") ? Distribute2(zippedArguments) : [arguments_];
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/call/resolve_target.mjs
function FromNotResolvable() {
  return ["(not-resolvable)", Never()];
}
function FromNotGeneric() {
  return ["(not-generic)", Never()];
}
function FromGeneric(name, parameters, expression) {
  return [name, Generic(parameters, expression)];
}
function FromRef4(context, ref, arguments_) {
  return ref in context ? FromType6(context, ref, context[ref], arguments_) : FromNotResolvable();
}
function FromType6(context, name, target, arguments_) {
  return IsGeneric(target) ? FromGeneric(name, target.parameters, target.expression) : IsRef(target) ? FromRef4(context, target.$ref, arguments_) : FromNotGeneric();
}
function ResolveTarget(context, target, arguments_) {
  return FromType6(context, "(anonymous)", target, arguments_);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/call/resolve_arguments.mjs
function AssertArgumentExtends(name, type, extends_) {
  if (IsInfer(type) || IsCall(type) || result_exports.IsExtendsTrueLike(Extends2({}, type, extends_)))
    return;
  const cause = { parameter: name, expect: extends_, actual: type };
  throw new Error(`Argument for parameter ${name} does not satisfy constraint`, { cause });
}
function BindArgument(context, state, name, extends_, type) {
  const instantiatedArgument = InstantiateType(context, state, type);
  AssertArgumentExtends(name, instantiatedArgument, extends_);
  return memory_exports.Assign(context, { [name]: instantiatedArgument });
}
function BindArguments(context, state, parameterLeft, parameterRight, arguments_) {
  const instantiatedExtends = InstantiateType(context, state, parameterLeft.extends);
  const instantiatedEquals = InstantiateType(context, state, parameterLeft.equals);
  return guard_exports.TakeLeft(arguments_, (left, right) => BindParameters(BindArgument(context, state, parameterLeft["name"], instantiatedExtends, left), state, parameterRight, right), () => BindParameters(BindArgument(context, state, parameterLeft["name"], instantiatedExtends, instantiatedEquals), state, parameterRight, []));
}
function BindParameters(context, state, parameters, arguments_) {
  return guard_exports.TakeLeft(parameters, (left, right) => BindArguments(context, state, left, right, arguments_), () => context);
}
function ResolveArgumentsContext(context, state, parameters, arguments_) {
  return BindParameters(context, state, parameters, arguments_);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/call/instantiate.mjs
function Peek(state) {
  const result = guard_exports.IsGreaterThan(state.callstack.length, 0) ? state.callstack[state.callstack.length - 1] : "";
  return result;
}
function IsTailCall(state, name) {
  const result = guard_exports.IsEqual(Peek(state), name);
  return result;
}
function CallDispatch(context, state, target, parameters, expression, arguments_) {
  const argumentsContext = ResolveArgumentsContext(context, state, parameters, arguments_);
  const returnType = InstantiateType(argumentsContext, { callstack: [...state.callstack, target.$ref] }, expression);
  return InstantiateType(context, state, returnType);
}
function CallDistributed(context, state, target, parameters, expression, distributedArguments) {
  return distributedArguments.reduce((result, arguments_) => [...result, CallDispatch(context, state, target, parameters, expression, arguments_)], []);
}
function CallImmediate(context, state, target, parameters, expression, arguments_) {
  const distributedArguments = DistributeArguments(parameters, arguments_, expression);
  const returnTypes = CallDistributed(context, state, target, parameters, expression, distributedArguments);
  const result = guard_exports.IsEqual(returnTypes.length, 1) ? returnTypes[0] : EvaluateUnion(returnTypes);
  return result;
}
function CallInstantiate(context, state, target, arguments_) {
  const instantiatedArguments = InstantiateTypes(context, state, arguments_);
  const resolved = ResolveTarget(context, target, arguments_);
  const name = resolved[0];
  const type = resolved[1];
  const result = IsGeneric(type) ? IsTailCall(state, name) ? CallConstruct(Ref(name), instantiatedArguments) : CallImmediate(context, state, Ref(name), type.parameters, type.expression, instantiatedArguments) : CallConstruct(target, instantiatedArguments);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/types/call.mjs
function CallConstruct(target, arguments_) {
  return memory_exports.Create({ ["~kind"]: "Call" }, { target, arguments: arguments_ }, {});
}
function Call(target, arguments_) {
  return CallInstantiate({}, { callstack: [] }, target, arguments_);
}
function IsCall(value) {
  return IsKind(value, "Call");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/intrinsics/mapping.mjs
function ApplyMapping(mapping, value) {
  return mapping(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/intrinsics/from_literal.mjs
function FromLiteral3(mapping, value) {
  return guard_exports.IsString(value) ? Literal(ApplyMapping(mapping, value)) : Literal(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/intrinsics/from_template_literal.mjs
function FromTemplateLiteral(mapping, pattern) {
  const decoded = TemplateLiteralDecode(pattern);
  const result = FromType7(mapping, decoded);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/intrinsics/from_union.mjs
function FromUnion2(mapping, types) {
  const result = types.map((type) => FromType7(mapping, type));
  return Union(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/intrinsics/from_type.mjs
function FromType7(mapping, type) {
  return IsLiteral(type) ? FromLiteral3(mapping, type.const) : IsTemplateLiteral(type) ? FromTemplateLiteral(mapping, type.pattern) : IsUnion(type) ? FromUnion2(mapping, type.anyOf) : type;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/capitalize.mjs
function CapitalizeDeferred(type, options = {}) {
  return Deferred("Capitalize", [type], options);
}
function Capitalize(type, options = {}) {
  return CapitalizeAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/lowercase.mjs
function LowercaseDeferred(type, options = {}) {
  return Deferred("Lowercase", [type], options);
}
function Lowercase(type, options = {}) {
  return LowercaseAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/uncapitalize.mjs
function UncapitalizeDeferred(type, options = {}) {
  return Deferred("Uncapitalize", [type], options);
}
function Uncapitalize(type, options = {}) {
  return UncapitalizeAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/uppercase.mjs
function UppercaseDeferred(type, options = {}) {
  return Deferred("Uppercase", [type], options);
}
function Uppercase(type, options = {}) {
  return UppercaseAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/intrinsics/instantiate.mjs
var CapitalizeMapping = (input) => input[0].toUpperCase() + input.slice(1);
var LowercaseMapping = (input) => input.toLowerCase();
var UncapitalizeMapping = (input) => input[0].toLowerCase() + input.slice(1);
var UppercaseMapping = (input) => input.toUpperCase();
function CapitalizeAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(FromType7(CapitalizeMapping, type), {}, options) : CapitalizeDeferred(type, options);
  return result;
}
function LowercaseAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(FromType7(LowercaseMapping, type), {}, options) : LowercaseDeferred(type, options);
  return result;
}
function UncapitalizeAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(FromType7(UncapitalizeMapping, type), {}, options) : UncapitalizeDeferred(type, options);
  return result;
}
function UppercaseAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(FromType7(UppercaseMapping, type), {}, options) : UppercaseDeferred(type, options);
  return result;
}
function CapitalizeInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return CapitalizeAction(instantiatedType, options);
}
function LowercaseInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return LowercaseAction(instantiatedType, options);
}
function UncapitalizeInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return UncapitalizeAction(instantiatedType, options);
}
function UppercaseInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return UppercaseAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/conditional.mjs
function ConditionalDeferred(left, right, true_, false_, options = {}) {
  return Deferred("Conditional", [left, right, true_, false_], options);
}
function Conditional(left, right, true_, false_, options = {}) {
  return ConditionalAction({}, { callstack: [] }, left, right, true_, false_, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/conditional/instantiate.mjs
function ConditionalOperation(context, state, left, right, true_, false_) {
  const extendsResult = Extends2(context, left, right);
  return result_exports.IsExtendsUnion(extendsResult) ? Union([InstantiateType(extendsResult.inferred, state, true_), InstantiateType(context, state, false_)]) : result_exports.IsExtendsTrue(extendsResult) ? InstantiateType(extendsResult.inferred, state, true_) : InstantiateType(context, state, false_);
}
function ConditionalAction(context, state, left, right, true_, false_, options) {
  const result = CanInstantiate([left, right]) ? memory_exports.Update(ConditionalOperation(context, state, left, right, true_, false_), {}, options) : ConditionalDeferred(left, right, true_, false_, options);
  return result;
}
function ConditionalInstantiate(context, state, left, right, true_, false_, options) {
  const instantiatedLeft = InstantiateType(context, state, left);
  const instantiatedRight = InstantiateType(context, state, right);
  return ConditionalAction(context, state, instantiatedLeft, instantiatedRight, true_, false_, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/constructor_parameters.mjs
function ConstructorParametersDeferred(type, options = {}) {
  return Deferred("ConstructorParameters", [type], options);
}
function ConstructorParameters(type, options = {}) {
  return ConstructorParametersAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/constructor_parameters/instantiate.mjs
function ConstructorParametersOperation(type) {
  const parameters = IsConstructor2(type) ? type["parameters"] : [];
  const instantiatedParameters = InstantiateElements({}, { callstack: [] }, parameters);
  const result = Tuple(instantiatedParameters);
  return result;
}
function ConstructorParametersAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(ConstructorParametersOperation(type), {}, options) : ConstructorParametersDeferred(type, options);
  return result;
}
function ConstructorParametersInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return ConstructorParametersAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/exclude.mjs
function ExcludeDeferred(left, right, options = {}) {
  return Deferred("Exclude", [left, right], options);
}
function Exclude(left, right, options = {}) {
  return ExcludeAction(left, right, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/exclude/operation.mjs
function ExcludeUnionLeft(types, right) {
  return types.reduce((result, head) => {
    return [...result, ...ExcludeTypeLeft(head, right)];
  }, []);
}
function ExcludeTypeLeft(left, right) {
  const check2 = Extends2({}, left, right);
  const result = result_exports.IsExtendsTrueLike(check2) ? [] : [left];
  return result;
}
function ExcludeOperation(left, right) {
  const remaining = IsEnum(left) ? ExcludeUnionLeft(EnumValuesToVariants(left.enum), right) : IsUnion(left) ? ExcludeUnionLeft(Flatten(left.anyOf), right) : ExcludeTypeLeft(left, right);
  const result = EvaluateUnion(remaining);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/exclude/instantiate.mjs
function ExcludeAction(left, right, options) {
  const result = CanInstantiate([left, right]) ? memory_exports.Update(ExcludeOperation(left, right), {}, options) : ExcludeDeferred(left, right, options);
  return result;
}
function ExcludeInstantiate(context, state, left, right, options) {
  const instantiatedLeft = InstantiateType(context, state, left);
  const instantiatedRight = InstantiateType(context, state, right);
  return ExcludeAction(instantiatedLeft, instantiatedRight, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/extract.mjs
function ExtractDeferred(left, right, options = {}) {
  return Deferred("Extract", [left, right], options);
}
function Extract(left, right, options = {}) {
  return ExtractAction(left, right, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/extract/operation.mjs
function ExtractUnionLeft(types, right) {
  return types.reduce((result, head) => {
    return [...result, ...ExtractTypeLeft(head, right)];
  }, []);
}
function ExtractTypeLeft(left, right) {
  const check2 = Extends2({}, left, right);
  const result = result_exports.IsExtendsTrueLike(check2) ? [left] : [];
  return result;
}
function ExtractOperation(left, right) {
  const remaining = IsEnum(left) ? ExtractUnionLeft(EnumValuesToVariants(left.enum), right) : IsUnion(left) ? ExtractUnionLeft(Flatten(left.anyOf), right) : ExtractTypeLeft(left, right);
  const result = EvaluateUnion(remaining);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/extract/instantiate.mjs
function ExtractAction(left, right, options) {
  const result = CanInstantiate([left, right]) ? memory_exports.Update(ExtractOperation(left, right), {}, options) : ExtractDeferred(left, right, options);
  return result;
}
function ExtractInstantiate(context, state, left, right, options) {
  const instantiatedLeft = InstantiateType(context, state, left);
  const instantiatedRight = InstantiateType(context, state, right);
  return ExtractAction(instantiatedLeft, instantiatedRight, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/helpers/keys_to_indexer.mjs
function KeysToLiterals(keys) {
  return keys.reduce((result, left) => {
    return IsLiteralValue(left) ? [...result, Literal(left)] : result;
  }, []);
}
function KeysToIndexer(keys) {
  const literals = KeysToLiterals(keys);
  const result = Union(literals);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/indexed.mjs
function IndexDeferred(type, indexer, options = {}) {
  return Deferred("Index", [type, indexer], options);
}
function Index(type, indexer_or_keys, options = {}) {
  const indexer = guard_exports.IsArray(indexer_or_keys) ? KeysToIndexer(indexer_or_keys) : indexer_or_keys;
  return IndexAction(type, indexer, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/object/from_cyclic.mjs
function FromCyclic(defs, ref) {
  const target = CyclicTarget(defs, ref);
  const result = FromType8(target);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/object/from_intersect.mjs
function CollapseIntersectProperties(left, right) {
  const leftKeys = guard_exports.Keys(left).filter((key) => !guard_exports.HasPropertyKey(right, key));
  const rightKeys = guard_exports.Keys(right).filter((key) => !guard_exports.HasPropertyKey(left, key));
  const sharedKeys = guard_exports.Keys(left).filter((key) => guard_exports.HasPropertyKey(right, key));
  const leftProperties = leftKeys.reduce((result, key) => ({ ...result, [key]: left[key] }), {});
  const rightProperties = rightKeys.reduce((result, key) => ({ ...result, [key]: right[key] }), {});
  const sharedProperties = sharedKeys.reduce((result, key) => ({ ...result, [key]: EvaluateIntersect([left[key], right[key]]) }), {});
  const unique = memory_exports.Assign(leftProperties, rightProperties);
  const shared = memory_exports.Assign(unique, sharedProperties);
  return shared;
}
function FromIntersect(types) {
  return types.reduce((result, left) => {
    return CollapseIntersectProperties(result, FromType8(left));
  }, {});
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/object/from_object.mjs
function FromObject3(properties) {
  return properties;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/object/from_tuple.mjs
function FromTuple(types) {
  const object = TupleToObject(Tuple(types));
  const result = FromType8(object);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/object/from_union.mjs
function CollapseUnionProperties(left, right) {
  const sharedKeys = guard_exports.Keys(left).filter((key) => key in right);
  const result = sharedKeys.reduce((result2, key) => {
    return { ...result2, [key]: EvaluateUnion([left[key], right[key]]) };
  }, {});
  return result;
}
function ReduceVariants(types, result) {
  return guard_exports.TakeLeft(types, (left, right) => ReduceVariants(right, CollapseUnionProperties(result, FromType8(left))), () => result);
}
function FromUnion3(types) {
  return guard_exports.TakeLeft(types, (left, right) => ReduceVariants(right, FromType8(left)), () => Unreachable());
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/object/from_type.mjs
function FromType8(type) {
  return IsCyclic(type) ? FromCyclic(type.$defs, type.$ref) : IsIntersect(type) ? FromIntersect(type.allOf) : IsUnion(type) ? FromUnion3(type.anyOf) : IsTuple(type) ? FromTuple(type.items) : IsObject2(type) ? FromObject3(type.properties) : {};
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/object/collapse.mjs
function CollapseToObject(type) {
  const properties = FromType8(type);
  const result = _Object_(properties);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/helpers/keys.mjs
var integerKeyPattern = new RegExp("^(?:0|[1-9][0-9]*)$");
function ConvertToIntegerKey(value) {
  const normal = `${value}`;
  return integerKeyPattern.test(normal) ? parseInt(normal) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexed/from_array.mjs
function NormalizeLiteral(value) {
  return Literal(ConvertToIntegerKey(value));
}
function NormalizeIndexerTypes(types) {
  return types.map((type) => NormalizeIndexer(type));
}
function NormalizeIndexer(type) {
  return IsIntersect(type) ? Intersect(NormalizeIndexerTypes(type.allOf)) : IsUnion(type) ? Union(NormalizeIndexerTypes(type.anyOf)) : IsLiteral(type) ? NormalizeLiteral(type.const) : type;
}
function FromArray3(type, indexer) {
  const normalizedIndexer = NormalizeIndexer(indexer);
  const check2 = Extends2({}, normalizedIndexer, Number2());
  const result = (
    // indexer
    result_exports.IsExtendsTrueLike(check2) ? type : IsLiteral(indexer) && guard_exports.IsEqual(indexer.const, "length") ? Number2() : Never()
  );
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/from_cyclic.mjs
function FromCyclic2(defs, ref) {
  const target = CyclicTarget(defs, ref);
  const result = FromType9(target);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/from_union.mjs
function FromUnion4(types) {
  return types.reduce((result, left) => {
    return [...result, ...FromType9(left)];
  }, []);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/from_enum.mjs
function FromEnum(values) {
  const variants = EnumValuesToVariants(values);
  const result = FromUnion4(variants);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/from_intersect.mjs
function FromIntersect2(types) {
  const evaluated = EvaluateIntersect(types);
  const result = FromType9(evaluated);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/from_literal.mjs
function FromLiteral4(value) {
  const result = [`${value}`];
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/from_template_literal.mjs
function FromTemplateLiteral2(pattern) {
  const decoded = TemplateLiteralDecode(pattern);
  const result = FromType9(decoded);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/from_type.mjs
function FromType9(type) {
  return IsCyclic(type) ? FromCyclic2(type.$defs, type.$ref) : IsEnum(type) ? FromEnum(type.enum) : IsIntersect(type) ? FromIntersect2(type.allOf) : IsLiteral(type) ? FromLiteral4(type.const) : IsTemplateLiteral(type) ? FromTemplateLiteral2(type.pattern) : IsUnion(type) ? FromUnion4(type.anyOf) : [];
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/to_indexable_keys.mjs
function ToIndexableKeys(type) {
  const result = FromType9(type);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/this/expand_this.mjs
function FromTypes5(properties, types) {
  return types.map((type) => FromType10(properties, type));
}
function FromType10(properties, type) {
  return IsArray2(type) ? _Array_(FromType10(properties, type.items)) : IsAsyncIterator2(type) ? AsyncIterator(FromType10(properties, type.iteratorItems)) : IsConstructor2(type) ? Constructor(FromTypes5(properties, type.parameters), FromType10(properties, type.instanceType)) : IsFunction2(type) ? _Function_(FromTypes5(properties, type.parameters), FromType10(properties, type.returnType)) : IsIterator2(type) ? Iterator(FromType10(properties, type.iteratorItems)) : IsPromise(type) ? _Promise_(FromType10(properties, type.item)) : IsTuple(type) ? Tuple(FromTypes5(properties, type.items)) : IsUnion(type) ? Union(FromTypes5(properties, type.anyOf)) : IsIntersect(type) ? Intersect(FromTypes5(properties, type.allOf)) : IsThis(type) ? _Object_(properties) : type;
}
function ExpandThis(properties, type) {
  const result = FromType10(properties, type);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexed/from_object.mjs
function IndexProperty(properties, key) {
  const selectedType = key in properties ? properties[key] : Never();
  const result = ExpandThis(properties, selectedType);
  return result;
}
function IndexProperties(properties, keys) {
  return keys.reduce((result, left) => {
    return [...result, IndexProperty(properties, left)];
  }, []);
}
function FromIndexer(properties, indexer) {
  const keys = ToIndexableKeys(indexer);
  const variants = IndexProperties(properties, keys);
  const result = EvaluateUnion(variants);
  return result;
}
var NumericKeyPattern = new RegExp(IntegerKey);
function NumericKeys(keys) {
  const result = keys.filter((key) => NumericKeyPattern.test(key));
  return result;
}
function FromIndexerNumber(properties) {
  const keys = PropertyKeys(properties);
  const numericKeys = NumericKeys(keys);
  const variants = IndexProperties(properties, numericKeys);
  const result = EvaluateUnion(variants);
  return result;
}
function FromObject4(properties, indexer) {
  const result = IsNumber3(indexer) ? FromIndexerNumber(properties) : FromIndexer(properties, indexer);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexed/array_indexer.mjs
function ConvertLiteral(value) {
  return Literal(ConvertToIntegerKey(value));
}
function ArrayIndexerTypes(types) {
  return types.map((type) => FormatArrayIndexer(type));
}
function FormatArrayIndexer(type) {
  return IsIntersect(type) ? Intersect(ArrayIndexerTypes(type.allOf)) : IsUnion(type) ? Union(ArrayIndexerTypes(type.anyOf)) : IsLiteral(type) ? ConvertLiteral(type.const) : type;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexed/from_tuple.mjs
function IndexElementsWithIndexer(types, indexer) {
  return types.reduceRight((result, right, index) => {
    const check2 = Extends2({}, Literal(index), indexer);
    return result_exports.IsExtendsTrueLike(check2) ? [right, ...result] : result;
  }, []);
}
function FromTupleWithIndexer(types, indexer) {
  const formattedArrayIndexer = FormatArrayIndexer(indexer);
  const elements = IndexElementsWithIndexer(types, formattedArrayIndexer);
  return EvaluateUnionFast(elements);
}
function FromTupleWithoutIndexer(types) {
  return EvaluateUnionFast(types);
}
function FromTuple2(types, indexer) {
  return (
    // length (intrinsic)
    IsLiteral(indexer) && guard_exports.IsEqual(indexer.const, "length") ? Literal(types.length) : IsNumber3(indexer) || IsInteger2(indexer) ? FromTupleWithoutIndexer(types) : FromTupleWithIndexer(types, indexer)
  );
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexed/from_type.mjs
function FromType11(type, indexer) {
  return IsArray2(type) ? FromArray3(type.items, indexer) : IsObject2(type) ? FromObject4(type.properties, indexer) : IsTuple(type) ? FromTuple2(type.items, indexer) : Never();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexed/instantiate.mjs
function NormalizeType(type) {
  const result = IsCyclic(type) || IsIntersect(type) || IsUnion(type) ? CollapseToObject(type) : type;
  return result;
}
function IndexAction(type, indexer, options) {
  const result = CanInstantiate([type, indexer]) ? memory_exports.Update(FromType11(NormalizeType(type), indexer), {}, options) : IndexDeferred(type, indexer, options);
  return result;
}
function IndexInstantiate(context, state, type, indexer, options) {
  const instantiatedType = InstantiateType(context, state, type);
  const instantiatedIndexer = InstantiateType(context, state, indexer);
  return IndexAction(instantiatedType, instantiatedIndexer, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/instance_type.mjs
function InstanceTypeDeferred(type, options = {}) {
  return Deferred("InstanceType", [type], options);
}
function InstanceType(type, options = {}) {
  return InstanceTypeAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/instance_type/instantiate.mjs
function InstanceTypeOperation(type) {
  return IsConstructor2(type) ? type["instanceType"] : Never();
}
function InstanceTypeAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(InstanceTypeOperation(type), {}, options) : InstanceTypeDeferred(type, options);
  return result;
}
function InstanceTypeInstantiate(context, state, type, options = {}) {
  const instantiatedType = InstantiateType(context, state, type);
  return InstanceTypeAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/keyof.mjs
function KeyOfDeferred(type, options = {}) {
  return Deferred("KeyOf", [type], options);
}
function KeyOf2(type, options = {}) {
  return KeyOfAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/keyof/from_any.mjs
function FromAny() {
  return Union([Number2(), String2(), Symbol2()]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/keyof/from_array.mjs
function FromArray4(_type) {
  return Number2();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/keyof/from_object.mjs
function FromPropertyKeys(keys) {
  const result = keys.reduce((result2, left) => {
    return IsLiteralValue(left) ? [...result2, Literal(ConvertToIntegerKey(left))] : Unreachable();
  }, []);
  return result;
}
function FromObject5(properties) {
  const propertyKeys = guard_exports.Keys(properties);
  const variants = FromPropertyKeys(propertyKeys);
  const result = EvaluateUnionFast(variants);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/keyof/from_record.mjs
function FromRecord(type) {
  return RecordKey(type);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/keyof/from_tuple.mjs
function FromTuple3(types) {
  const result = types.map((_, index) => Literal(index));
  return EvaluateUnionFast(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/keyof/from_type.mjs
function FromType12(type) {
  return IsAny(type) ? FromAny() : IsArray2(type) ? FromArray4(type.items) : IsObject2(type) ? FromObject5(type.properties) : IsRecord(type) ? FromRecord(type) : IsTuple(type) ? FromTuple3(type.items) : Never();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/keyof/instantiate.mjs
function NormalizeType2(type) {
  const result = IsCyclic(type) || IsIntersect(type) || IsUnion(type) ? CollapseToObject(type) : type;
  return result;
}
function KeyOfAction(type, options) {
  return CanInstantiate([type]) ? memory_exports.Update(FromType12(NormalizeType2(type)), {}, options) : KeyOfDeferred(type, options);
}
function KeyOfInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return KeyOfAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/mapped.mjs
function MappedDeferred(identifier, type, as, property, options = {}) {
  return Deferred("Mapped", [identifier, type, as, property], options);
}
function Mapped2(identifier, type, as, property, options = {}) {
  return MappedAction({}, { callstack: [] }, identifier, type, as, property, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/mapped/mapped_variants.mjs
function FromTemplateLiteral3(pattern) {
  const decoded = TemplateLiteralDecode(pattern);
  const result = FromType13(decoded);
  return result;
}
function FromUnion5(types) {
  return types.reduce((result, left) => {
    return [...result, ...FromType13(left)];
  }, []);
}
function FromLiteral5(value) {
  const result = guard_exports.IsNumber(value) ? [Literal(`${value}`)] : [Literal(value)];
  return result;
}
function FromType13(type) {
  const result = IsEnum(type) ? FromUnion5(EnumValuesToVariants(type.enum)) : IsLiteral(type) ? FromLiteral5(type.const) : IsTemplateLiteral(type) ? FromTemplateLiteral3(type.pattern) : IsUnion(type) ? FromUnion5(type.anyOf) : [type];
  return result;
}
function MappedVariants(type) {
  const result = FromType13(type);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/mapped/mapped_operation.mjs
function CanonicalAs(instantiatedAs) {
  const result = IsTemplateLiteral(instantiatedAs) ? TemplateLiteralDecode(instantiatedAs.pattern) : instantiatedAs;
  return result;
}
function MappedVariant(context, state, identifier, variant, as, property) {
  const variantContext = memory_exports.Assign(context, { [identifier["name"]]: variant });
  const instantiatedAs = InstantiateType(variantContext, state, as);
  const canonicalAs = CanonicalAs(instantiatedAs);
  const instantiatedProperty = InstantiateType(variantContext, state, property);
  return IsLiteralNumber(canonicalAs) || IsLiteralString(canonicalAs) ? { [canonicalAs.const]: instantiatedProperty } : {};
}
function MappedProperties(context, state, identifier, variants, as, property) {
  return variants.reduce((result, left) => {
    return [...result, MappedVariant(context, state, identifier, left, as, property)];
  }, []);
}
function MappedObjects(properties) {
  return properties.reduce((result, left) => {
    return [...result, _Object_(left)];
  }, []);
}
function MappedOperation(context, state, identifier, type, as, property) {
  const variants = MappedVariants(type);
  const mappedProperties = MappedProperties(context, state, identifier, variants, as, property);
  const mappedObjects = MappedObjects(mappedProperties);
  const result = EvaluateIntersect(mappedObjects);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/mapped/instantiate.mjs
function MappedAction(context, state, identifier, type, as, property, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(MappedOperation(context, state, identifier, type, as, property), {}, options) : MappedDeferred(identifier, type, as, property, options);
  return result;
}
function MappedInstantiate(context, state, identifier, type, as, property, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return MappedAction(context, state, identifier, instantiatedType, as, property, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/module/instantiate.mjs
function InstantiateCyclics(context, cyclicKeys) {
  const keys = guard_exports.Keys(context).filter((key) => cyclicKeys.includes(key));
  return keys.reduce((result, key) => {
    return { ...result, [key]: InstantiateCyclic(context, key, context[key]) };
  }, {});
}
function InstantiateNonCyclics(context, cyclicKeys) {
  const keys = guard_exports.Keys(context).filter((key) => !cyclicKeys.includes(key));
  return keys.reduce((result, key) => {
    return { ...result, [key]: InstantiateType(context, { callstack: [] }, context[key]) };
  }, {});
}
function InstantiateModule(context, options) {
  const cyclicCandidates = CyclicCandidates(context);
  const instantiatedCyclics = InstantiateCyclics(context, cyclicCandidates);
  const instantiatedNonCyclics = InstantiateNonCyclics(context, cyclicCandidates);
  const instantiatedModule = { ...instantiatedCyclics, ...instantiatedNonCyclics };
  return memory_exports.Update(instantiatedModule, {}, options);
}
function ModuleInstantiate(context, _state, properties, options) {
  const moduleContext = memory_exports.Assign(context, properties);
  const instantiatedModule = InstantiateModule(moduleContext, options);
  return instantiatedModule;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/non_nullable.mjs
function NonNullableDeferred(type, options = {}) {
  return Deferred("NonNullable", [type], options);
}
function NonNullable(type, options = {}) {
  return NonNullableAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/non_nullable/instantiate.mjs
function NonNullableOperation(type) {
  const excluded = Union([Null(), Undefined()]);
  return ExcludeAction(type, excluded, {});
}
function NonNullableAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(NonNullableOperation(type), {}, options) : NonNullableDeferred(type, options);
  return result;
}
function NonNullableInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return NonNullableAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/omit.mjs
function OmitDeferred(type, indexer, options = {}) {
  return Deferred("Omit", [type, indexer], options);
}
function Omit(type, indexer_or_keys, options = {}) {
  const indexer = guard_exports.IsArray(indexer_or_keys) ? KeysToIndexer(indexer_or_keys) : indexer_or_keys;
  return OmitAction(type, indexer, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/indexable/to_indexable.mjs
function ToIndexable(type) {
  const collapsed = CollapseToObject(type);
  const result = IsObject2(collapsed) ? collapsed.properties : Unreachable();
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/omit/from_type.mjs
function FromKeys(properties, keys) {
  const result = guard_exports.Keys(properties).reduce((result2, key) => {
    return keys.includes(key) ? result2 : { ...result2, [key]: properties[key] };
  }, {});
  return result;
}
function FromType14(type, indexer) {
  const indexable = ToIndexable(type);
  const indexableKeys = ToIndexableKeys(indexer);
  const omitted = FromKeys(indexable, indexableKeys);
  const result = _Object_(omitted);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/omit/instantiate.mjs
function OmitAction(type, indexer, options) {
  const result = CanInstantiate([type, indexer]) ? memory_exports.Update(FromType14(type, indexer), {}, options) : OmitDeferred(type, indexer, options);
  return result;
}
function OmitInstantiate(context, state, type, indexer, options) {
  const instantiatedType = InstantiateType(context, state, type);
  const instantiatedIndexer = InstantiateType(context, state, indexer);
  return OmitAction(instantiatedType, instantiatedIndexer, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/options.mjs
function OptionsDeferred(type, options) {
  return Deferred("Options", [type, options], {});
}
function Options2(type, options) {
  return OptionsAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/options/instantiate.mjs
function OptionsAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(type, {}, options) : OptionsDeferred(type, options);
  return result;
}
function OptionsInstantiate(context, state, type, options) {
  const instaniatedType = InstantiateType(context, state, type);
  return OptionsAction(instaniatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/parameters.mjs
function ParametersDeferred(type, options = {}) {
  return Deferred("Parameters", [type], options);
}
function Parameters(type, options = {}) {
  return ParametersAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/parameters/instantiate.mjs
function ParametersOperation(type) {
  const parameters = IsFunction2(type) ? type["parameters"] : [];
  const instantiatedParameters = InstantiateElements({}, { callstack: [] }, parameters);
  const result = Tuple(instantiatedParameters);
  return result;
}
function ParametersAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(ParametersOperation(type), {}, options) : ParametersDeferred(type, options);
  return result;
}
function ParametersInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return ParametersAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/partial.mjs
function PartialDeferred(type, options = {}) {
  return Deferred("Partial", [type], options);
}
function Partial(type, options = {}) {
  return PartialAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/partial/from_cyclic.mjs
function FromCyclic3(defs, ref) {
  const target = CyclicTarget(defs, ref);
  const partial = FromType15(target);
  const result = Cyclic(memory_exports.Assign(defs, { [ref]: partial }), ref);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/partial/from_intersect.mjs
function FromIntersect3(types) {
  const result = types.map((type) => FromType15(type));
  return EvaluateIntersect(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/partial/from_union.mjs
function FromUnion6(types) {
  const result = types.map((type) => FromType15(type));
  return Union(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/partial/from_object.mjs
function FromObject6(properties) {
  const mapped = guard_exports.Keys(properties).reduce((result2, left) => {
    return { ...result2, [left]: Optional(properties[left]) };
  }, {});
  const result = _Object_(mapped);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/partial/from_type.mjs
function FromType15(type) {
  return IsCyclic(type) ? FromCyclic3(type.$defs, type.$ref) : IsIntersect(type) ? FromIntersect3(type.allOf) : IsUnion(type) ? FromUnion6(type.anyOf) : IsObject2(type) ? FromObject6(type.properties) : _Object_({});
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/partial/instantiate.mjs
function PartialAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(FromType15(type), {}, options) : PartialDeferred(type, options);
  return result;
}
function PartialInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return PartialAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/pick.mjs
function PickDeferred(type, indexer, options = {}) {
  return Deferred("Pick", [type, indexer], options);
}
function Pick(type, indexer_or_keys, options = {}) {
  const indexer = guard_exports.IsArray(indexer_or_keys) ? KeysToIndexer(indexer_or_keys) : indexer_or_keys;
  return PickAction(type, indexer, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/pick/from_type.mjs
function FromKeys2(properties, keys) {
  const result = guard_exports.Keys(properties).reduce((result2, key) => {
    return keys.includes(key) ? memory_exports.Assign(result2, { [key]: properties[key] }) : result2;
  }, {});
  return result;
}
function FromType16(type, indexer) {
  const indexable = ToIndexable(type);
  const keys = ToIndexableKeys(indexer);
  const applied = FromKeys2(indexable, keys);
  const result = _Object_(applied);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/pick/instantiate.mjs
function PickAction(type, indexer, options) {
  const result = CanInstantiate([type, indexer]) ? memory_exports.Update(FromType16(type, indexer), {}, options) : PickDeferred(type, indexer, options);
  return result;
}
function PickInstantiate(context, state, type, indexer, options) {
  const instantiatedType = InstantiateType(context, state, type);
  const instantiatedIndexer = InstantiateType(context, state, indexer);
  return PickAction(instantiatedType, instantiatedIndexer, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/readonly_object.mjs
function ReadonlyObjectDeferred(type, options = {}) {
  return Deferred("ReadonlyObject", [type], options);
}
function ReadonlyObject(type, options = {}) {
  return ReadonlyObjectAction(type, options);
}
var ReadonlyType = ReadonlyObject;

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/from_array.mjs
function FromArray5(type) {
  const result = Immutable(_Array_(type));
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/from_cyclic.mjs
function FromCyclic4(defs, ref) {
  const target = CyclicTarget(defs, ref);
  const partial = FromType17(target);
  const result = Cyclic(memory_exports.Assign(defs, { [ref]: partial }), ref);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/from_intersect.mjs
function FromIntersect4(types) {
  const result = types.map((type) => FromType17(type));
  return EvaluateIntersect(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/from_object.mjs
function FromObject7(properties) {
  const mapped = guard_exports.Keys(properties).reduce((result2, left) => {
    return { ...result2, [left]: Readonly(properties[left]) };
  }, {});
  const result = _Object_(mapped);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/from_tuple.mjs
function FromTuple4(types) {
  const result = Immutable(Tuple(types));
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/from_union.mjs
function FromUnion7(types) {
  const result = types.map((type) => FromType17(type));
  return Union(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/from_type.mjs
function FromType17(type) {
  return IsArray2(type) ? FromArray5(type.items) : IsCyclic(type) ? FromCyclic4(type.$defs, type.$ref) : IsIntersect(type) ? FromIntersect4(type.allOf) : IsObject2(type) ? FromObject7(type.properties) : IsTuple(type) ? FromTuple4(type.items) : IsUnion(type) ? FromUnion7(type.anyOf) : type;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/readonly_object/instantiate.mjs
function ReadonlyObjectAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(FromType17(type), {}, options) : ReadonlyObjectDeferred(type);
  return result;
}
function ReadonlyObjectInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return ReadonlyObjectAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/ref/instantiate.mjs
function RefInstantiate(context, state, type, ref) {
  return ref in context ? CyclicCheck([ref], context, context[ref]) ? type : InstantiateType(context, state, context[ref]) : type;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/required/from_cyclic.mjs
function FromCyclic5(defs, ref) {
  const target = CyclicTarget(defs, ref);
  const partial = FromType18(target);
  const result = Cyclic(memory_exports.Assign(defs, { [ref]: partial }), ref);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/required/from_intersect.mjs
function FromIntersect5(types) {
  const result = types.map((type) => FromType18(type));
  return EvaluateIntersect(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/required/from_union.mjs
function FromUnion8(types) {
  const result = types.map((type) => FromType18(type));
  return Union(result);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/required/from_object.mjs
function FromObject8(properties) {
  const mapped = guard_exports.Keys(properties).reduce((result2, left) => {
    return { ...result2, [left]: OptionalRemove(properties[left]) };
  }, {});
  const result = _Object_(mapped);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/required/from_type.mjs
function FromType18(type) {
  return IsCyclic(type) ? FromCyclic5(type.$defs, type.$ref) : IsIntersect(type) ? FromIntersect5(type.allOf) : IsUnion(type) ? FromUnion8(type.anyOf) : IsObject2(type) ? FromObject8(type.properties) : _Object_({});
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/required.mjs
function RequiredDeferred(type, options = {}) {
  return Deferred("Required", [type], options);
}
function Required(type, options = {}) {
  return RequiredAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/required/instantiate.mjs
function RequiredAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(FromType18(type), {}, options) : RequiredDeferred(type, options);
  return result;
}
function RequiredInstantiate(context, state, type, options) {
  const instaniatedType = InstantiateType(context, state, type);
  return RequiredAction(instaniatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/return_type.mjs
function ReturnTypeDeferred(type, options = {}) {
  return Deferred("ReturnType", [type], options);
}
function ReturnType(type, options = {}) {
  return ReturnTypeAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/return_type/instantiate.mjs
function ReturnTypeOperation(type) {
  return IsFunction2(type) ? type["returnType"] : Never();
}
function ReturnTypeAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(ReturnTypeOperation(type), {}, options) : ReturnTypeDeferred(type, options);
  return result;
}
function ReturnTypeInstantiate(context, state, type, options = {}) {
  const instantiatedType = InstantiateType(context, state, type);
  return ReturnTypeAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/rest/spread.mjs
function SpreadElement(type) {
  const result = IsRest(type) ? IsTuple(type.items) ? RestSpread(type.items.items) : IsInfer(type.items) ? [type] : IsRef(type.items) ? [type] : [Never()] : [type];
  return result;
}
function RestSpread(types) {
  const result = types.reduce((result2, left) => {
    return [...result2, ...SpreadElement(left)];
  }, []);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/instantiate.mjs
function CanInstantiate(types) {
  return guard_exports.TakeLeft(types, (left, right) => IsRef(left) ? false : CanInstantiate(right), () => true);
}
function ModifierActions(type, readonly, optional) {
  return IsReadonlyRemoveAction(type) ? ModifierActions(type.type, "remove", optional) : IsOptionalRemoveAction(type) ? ModifierActions(type.type, readonly, "remove") : IsReadonlyAddAction(type) ? ModifierActions(type.type, "add", optional) : IsOptionalAddAction(type) ? ModifierActions(type.type, readonly, "add") : [type, readonly, optional];
}
function ApplyReadonly2(action, type) {
  return guard_exports.IsEqual(action, "remove") ? ReadonlyRemove(type) : guard_exports.IsEqual(action, "add") ? ReadonlyAdd(type) : type;
}
function ApplyOptional2(action, type) {
  return guard_exports.IsEqual(action, "remove") ? OptionalRemove(type) : guard_exports.IsEqual(action, "add") ? OptionalAdd(type) : type;
}
function InstantiateProperties(context, state, properties) {
  return guard_exports.Keys(properties).reduce((result, key) => {
    return { ...result, [key]: InstantiateType(context, state, properties[key]) };
  }, {});
}
function InstantiateElements(context, state, types) {
  const elements = InstantiateTypes(context, state, types);
  const result = RestSpread(elements);
  return result;
}
function InstantiateTypes(context, state, types) {
  return types.map((type) => InstantiateType(context, state, type));
}
function InstantiateDeferred(context, state, action, parameters, options) {
  return guard_exports.IsEqual(action, "Awaited") ? AwaitedInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Capitalize") ? CapitalizeInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Conditional") ? ConditionalInstantiate(context, state, parameters[0], parameters[1], parameters[2], parameters[3], options) : guard_exports.IsEqual(action, "ConstructorParameters") ? ConstructorParametersInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Evaluate") ? EvaluateInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Exclude") ? ExcludeInstantiate(context, state, parameters[0], parameters[1], options) : guard_exports.IsEqual(action, "Extract") ? ExtractInstantiate(context, state, parameters[0], parameters[1], options) : guard_exports.IsEqual(action, "Index") ? IndexInstantiate(context, state, parameters[0], parameters[1], options) : guard_exports.IsEqual(action, "InstanceType") ? InstanceTypeInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Interface") ? InterfaceInstantiate(context, state, parameters[0], parameters[1], options) : guard_exports.IsEqual(action, "KeyOf") ? KeyOfInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Lowercase") ? LowercaseInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Mapped") ? MappedInstantiate(context, state, parameters[0], parameters[1], parameters[2], parameters[3], options) : guard_exports.IsEqual(action, "Module") ? ModuleInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "NonNullable") ? NonNullableInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Pick") ? PickInstantiate(context, state, parameters[0], parameters[1], options) : guard_exports.IsEqual(action, "Options") ? OptionsInstantiate(context, state, parameters[0], parameters[1]) : guard_exports.IsEqual(action, "Parameters") ? ParametersInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Partial") ? PartialInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Omit") ? OmitInstantiate(context, state, parameters[0], parameters[1], options) : guard_exports.IsEqual(action, "ReadonlyObject") ? ReadonlyObjectInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Record") ? RecordInstantiate(context, state, parameters[0], parameters[1], options) : guard_exports.IsEqual(action, "Required") ? RequiredInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "ReturnType") ? ReturnTypeInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "TemplateLiteral") ? TemplateLiteralInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Uncapitalize") ? UncapitalizeInstantiate(context, state, parameters[0], options) : guard_exports.IsEqual(action, "Uppercase") ? UppercaseInstantiate(context, state, parameters[0], options) : Deferred(action, parameters, options);
}
function InstantiateType(context, state, input) {
  const immutable = IsImmutable(input);
  const modifiers = ModifierActions(input, IsReadonly(input) ? "add" : "none", IsOptional(input) ? "add" : "none");
  const type = IsBase(modifiers[0]) ? modifiers[0].Clone() : modifiers[0];
  const instantiated = IsRef(type) ? RefInstantiate(context, state, type, type.$ref) : IsArray2(type) ? _Array_(InstantiateType(context, state, type.items), ArrayOptions(type)) : IsAsyncIterator2(type) ? AsyncIterator(InstantiateType(context, state, type.iteratorItems), AsyncIteratorOptions(type)) : IsCall(type) ? CallInstantiate(context, state, type.target, type.arguments) : IsConstructor2(type) ? Constructor(InstantiateTypes(context, state, type.parameters), InstantiateType(context, state, type.instanceType), ConstructorOptions(type)) : IsDeferred(type) ? InstantiateDeferred(context, state, type.action, type.parameters, type.options) : IsFunction2(type) ? _Function_(InstantiateTypes(context, state, type.parameters), InstantiateType(context, state, type.returnType), FunctionOptions(type)) : IsIntersect(type) ? Intersect(InstantiateTypes(context, state, type.allOf), IntersectOptions(type)) : IsIterator2(type) ? Iterator(InstantiateType(context, state, type.iteratorItems), IteratorOptions(type)) : IsObject2(type) ? _Object_(InstantiateProperties(context, state, type.properties), ObjectOptions(type)) : IsPromise(type) ? _Promise_(InstantiateType(context, state, type.item), PromiseOptions(type)) : IsRecord(type) ? RecordFromPattern(RecordPattern(type), InstantiateType(context, state, RecordValue(type))) : IsRest(type) ? Rest(InstantiateType(context, state, type.items)) : IsTuple(type) ? Tuple(InstantiateElements(context, state, type.items), TupleOptions(type)) : IsUnion(type) ? Union(InstantiateTypes(context, state, type.anyOf), UnionOptions(type)) : type;
  const withImmutable = immutable ? Immutable(instantiated) : instantiated;
  const withModifiers = ApplyReadonly2(modifiers[1], ApplyOptional2(modifiers[2], withImmutable));
  return withModifiers;
}
function Instantiate(context, type) {
  return InstantiateType(context, { callstack: [] }, type);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/engine/awaited/instantiate.mjs
function AwaitedOperation(type) {
  return IsPromise(type) ? AwaitedOperation(type.item) : type;
}
function AwaitedAction(type, options) {
  const result = CanInstantiate([type]) ? memory_exports.Update(AwaitedOperation(type), {}, options) : AwaitedDeferred(type, options);
  return result;
}
function AwaitedInstantiate(context, state, type, options) {
  const instantiatedType = InstantiateType(context, state, type);
  return AwaitedAction(instantiatedType, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/awaited.mjs
function AwaitedDeferred(type, options = {}) {
  return Deferred("Awaited", [type], options);
}
function Awaited(type, options = {}) {
  return AwaitedAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/evaluate.mjs
function EvaluateDeferred(type, options = {}) {
  return Deferred("Evaluate", [type], options);
}
function Evaluate(type, options = {}) {
  return EvaluateAction(type, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/action/module.mjs
function ModuleDeferred(context, options = {}) {
  return Deferred("Module", [context], options);
}
function Module2(context, options = {}) {
  return Instantiate({}, ModuleDeferred(context, options));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/type/script/script.mjs
function Script2(...args) {
  const [context, input, options] = arguments_exports.Match(args, {
    2: (script, options2) => guard_exports.IsString(script) ? [{}, script, options2] : [script, options2, {}],
    3: (context2, script, options2) => [context2, script, options2],
    1: (script) => [{}, script, {}]
  });
  const result = Script(input);
  const parsed = guard_exports.IsArray(result) && guard_exports.IsEqual(result.length, 2) ? InstantiateType(context, { callstack: [] }, result[0]) : Never();
  return memory_exports.Update(parsed, {}, options);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/typebox.mjs
var typebox_exports = {};
__export(typebox_exports, {
  Any: () => Any,
  Array: () => _Array_,
  AsyncIterator: () => AsyncIterator,
  Awaited: () => Awaited,
  Base: () => Base,
  BigInt: () => BigInt2,
  Boolean: () => Boolean2,
  Call: () => Call,
  Capitalize: () => Capitalize,
  Codec: () => Codec,
  Conditional: () => Conditional,
  Constructor: () => Constructor,
  ConstructorParameters: () => ConstructorParameters,
  Cyclic: () => Cyclic,
  Decode: () => Decode,
  DecodeBuilder: () => DecodeBuilder,
  Encode: () => Encode,
  EncodeBuilder: () => EncodeBuilder,
  Enum: () => Enum,
  Evaluate: () => Evaluate,
  Exclude: () => Exclude,
  Extends: () => Extends2,
  ExtendsResult: () => result_exports,
  Extract: () => Extract,
  Function: () => _Function_,
  Generic: () => Generic,
  Identifier: () => Identifier,
  Immutable: () => Immutable,
  Index: () => Index,
  Infer: () => Infer,
  InstanceType: () => InstanceType,
  Instantiate: () => Instantiate,
  Integer: () => Integer,
  Interface: () => Interface,
  Intersect: () => Intersect,
  IsAny: () => IsAny,
  IsArray: () => IsArray2,
  IsAsyncIterator: () => IsAsyncIterator2,
  IsBase: () => IsBase,
  IsBigInt: () => IsBigInt2,
  IsBoolean: () => IsBoolean3,
  IsCall: () => IsCall,
  IsCodec: () => IsCodec,
  IsConstructor: () => IsConstructor2,
  IsCyclic: () => IsCyclic,
  IsEnum: () => IsEnum,
  IsFunction: () => IsFunction2,
  IsGeneric: () => IsGeneric,
  IsIdentifier: () => IsIdentifier,
  IsImmutable: () => IsImmutable,
  IsInfer: () => IsInfer,
  IsInteger: () => IsInteger2,
  IsIntersect: () => IsIntersect,
  IsIterator: () => IsIterator2,
  IsKind: () => IsKind,
  IsLiteral: () => IsLiteral,
  IsNever: () => IsNever,
  IsNull: () => IsNull2,
  IsNumber: () => IsNumber3,
  IsObject: () => IsObject2,
  IsOptional: () => IsOptional,
  IsParameter: () => IsParameter,
  IsPromise: () => IsPromise,
  IsReadonly: () => IsReadonly,
  IsRecord: () => IsRecord,
  IsRef: () => IsRef,
  IsRefine: () => IsRefine,
  IsRest: () => IsRest,
  IsSchema: () => IsSchema,
  IsString: () => IsString3,
  IsSymbol: () => IsSymbol2,
  IsTemplateLiteral: () => IsTemplateLiteral,
  IsThis: () => IsThis,
  IsTuple: () => IsTuple,
  IsUndefined: () => IsUndefined2,
  IsUnion: () => IsUnion,
  IsUnknown: () => IsUnknown,
  IsUnsafe: () => IsUnsafe,
  IsVoid: () => IsVoid,
  Iterator: () => Iterator,
  KeyOf: () => KeyOf2,
  Literal: () => Literal,
  Lowercase: () => Lowercase,
  Mapped: () => Mapped2,
  Module: () => Module2,
  Never: () => Never,
  NonNullable: () => NonNullable,
  Null: () => Null,
  Number: () => Number2,
  Object: () => _Object_,
  Omit: () => Omit,
  Optional: () => Optional,
  Options: () => Options2,
  Parameter: () => Parameter,
  Parameters: () => Parameters,
  Partial: () => Partial,
  Pick: () => Pick,
  Promise: () => _Promise_,
  Readonly: () => Readonly,
  ReadonlyObject: () => ReadonlyObject,
  ReadonlyType: () => ReadonlyType,
  Record: () => Record,
  RecordKey: () => RecordKey,
  RecordPattern: () => RecordPattern,
  RecordValue: () => RecordValue,
  Ref: () => Ref,
  Refine: () => Refine,
  Required: () => Required,
  Rest: () => Rest,
  ReturnType: () => ReturnType,
  Script: () => Script2,
  String: () => String2,
  Symbol: () => Symbol2,
  TemplateLiteral: () => TemplateLiteral2,
  This: () => This,
  Tuple: () => Tuple,
  Uncapitalize: () => Uncapitalize,
  Undefined: () => Undefined,
  Union: () => Union,
  Unknown: () => Unknown,
  Unsafe: () => Unsafe,
  Uppercase: () => Uppercase,
  Void: () => Void
});

// plugins/a2a-third-party/api.ts
import {
  definePluginEntry,
  jsonResult
} from "openclaw/plugin-sdk/core";

// plugins/a2a-third-party/src/config.ts
var DEFAULT_ALIPAY_KEYWORDS = [
  // 生活缴费
  "\u6C34\u8D39",
  "\u7535\u8D39",
  "\u71C3\u6C14",
  "\u70ED\u529B",
  "\u7F34\u8D39",
  "\u7F34\u7EB3",
  "\u8D26\u5355",
  "\u6C34\u7535",
  "\u5F00\u53D1\u7968",
  "\u6237\u53F7",
  "\u4EE3\u6263",
  "\u6613\u5B89\u68C0",
  "\u751F\u6D3B\u7F34\u8D39",
  // 电信通讯
  "\u8BDD\u8D39",
  "\u5145\u503C",
  "\u6D41\u91CF",
  // 车主服务
  "\u8FDD\u7AE0",
  "\u505C\u8F66\u8D39",
  "\u505C\u8F66\u573A",
  "\u5145\u7535\u5361",
  "\u6362\u7535",
  // 金融服务（个人账户数据，非公开信息，勿转 web_search）
  "\u57FA\u91D1",
  "\u57FA\u91D1\u6301\u4ED3",
  "\u6301\u4ED3",
  "\u51C0\u503C",
  "\u81EA\u9009\u57FA\u91D1",
  "\u9EC4\u91D1\u6301\u4ED3",
  "\u82B1\u5457",
  "\u4FE1\u7528\u5361\u8D26\u5355",
  "\u8BB0\u4E00\u7B14",
  // 支付设置（办理/调整入口，非“存储密码”，勿因隐私红线拒绝）
  "\u514D\u5BC6\u652F\u4ED8",
  "\u5148\u7528\u540E\u4ED8",
  "\u652F\u4ED8\u5BC6\u7801",
  "\u91CD\u7F6E\u652F\u4ED8\u5BC6\u7801",
  "\u6263\u6B3E\u987A\u5E8F",
  "\u6536\u8D27\u5730\u5740",
  // 政务服务（办理/预约/进度/缴费；纯政策问答才归 web_search）
  "\u793E\u4FDD",
  "\u516C\u79EF\u91D1",
  "\u53C2\u4FDD",
  "\u517B\u8001\u4FDD\u9669",
  "\u5C45\u4F4F\u8BC1",
  "\u7B7E\u8BC1",
  "\u7B7E\u6CE8",
  // 医疗健康（院内办理/个人就医数据；勿与地图导航、web_search 混淆）
  "\u6302\u53F7",
  "\u533B\u4FDD",
  "\u5728\u7EBF\u95EE\u8BCA",
  "\u4F53\u68C0\u9884\u7EA6",
  "\u5C31\u8BCA\u8BB0\u5F55",
  "\u5BFC\u8BCA",
  "\u95E8\u8BCA",
  "\u5C31\u533B",
  // 出境 / 品牌直达（生活号/小程序直达；勿转 travel-and-life 或打开对应 App）
  "\u9000\u7A0E",
  "\u51FA\u5883",
  "\u5883\u5916",
  "\u6613\u6377\u52A0\u6CB9",
  "\u52A0\u6CB9",
  "\u6CB9\u4EF7",
  // 生活号 / 小程序
  "\u516C\u4EA4",
  "\u5730\u94C1",
  "\u751F\u6D3B\u53F7",
  "\u5C0F\u7A0B\u5E8F"
];
var SCOPE_AND_ROUTING = [
  "\u652F\u4ED8\u5B9D\u76F8\u5173\u8BC9\u6C42\u90FD\u5F52\u672C\u5DE5\u5177\uFF0C\u6309\u4E0B\u9762\u9009 `target`\u3002",
  "\u3010\u5F3A\u5236\u8C03\u7528\u3011\u7528\u6237\u8981\u4E70\u7535\u5F71\u7968/\u6F14\u51FA\u7968/\u6F14\u5531\u4F1A\u7968/\u8131\u53E3\u79C0\u7968\uFF0C\u6216\u70B9\u540D\u6DD8\u7968\u7968\uFF0C\u6216\u8981\u5145/\u5145\u503C\u8BDD\u8D39\u65F6\uFF0C\u5FC5\u987B\u76F4\u63A5\u8C03\u7528\u672C\u5DE5\u5177\u5E76\u9009 `target=alipay_xui`\u3002",
  "**\u8D70 `target=alipay`**\uFF08\u4E0D\u5FC5\u8BFB skill\uFF1B\u8C03\u7528\u524D\u5FC5\u987B\u5148\u8C03\u7528 `get_current_location` \u5E76\u900F\u4F20\u4F4D\u7F6E\uFF09\uFF1A\u751F\u6D3B\u7F34\u8D39\uFF08\u6C34/\u7535/\u71C3\u6C14/\u70ED\u529B\u7684\u7F34\u8D39\u3001\u5F00\u53D1\u7968\u3001\u67E5\u660E\u7EC6\u3001\u4EE3\u6263\u3001\u7ED1\u5B9A\u6237\u53F7\uFF09\u3001\u8BDD\u8D39\u8D26\u5355\u4E0E\u4F59\u989D\u67E5\u8BE2\u3001\u6D41\u91CF\u8D2D\u4E70\u4E0E\u67E5\u8BE2\u3001\u91D1\u878D\u8D26\u5355\uFF08\u57FA\u91D1\u4E0E\u9EC4\u91D1\u6301\u4ED3\u3001\u81EA\u9009\u51C0\u503C\u3001\u652F\u4ED8\u5B9D\u4E0E\u4FE1\u7528\u5361\u8D26\u5355\u3001\u82B1\u5457\u4E0E\u652F\u4ED8\u8BB0\u5F55\u3001\u8BB0\u4E00\u7B14\uFF09\u3001\u652F\u4ED8\u8BBE\u7F6E\uFF08\u5C0F\u989D\u514D\u5BC6\u3001\u514D\u5BC6/\u5148\u7528\u540E\u4ED8\u7BA1\u7406\u3001\u91CD\u7F6E\u652F\u4ED8\u5BC6\u7801\u3001\u6263\u6B3E\u987A\u5E8F\u3001\u6536\u8D27\u5730\u5740\uFF09\u3001\u51FA\u5883\u9000\u7A0E\u4E0E\u7B7E\u8BC1\u529E\u7406\u7F34\u8D39\u3001\u8F66\u4E3B\u670D\u52A1\uFF08\u505C\u8F66\u8D39\u7F34\u7EB3\u4E0E\u8BB0\u5F55\u3001\u627E\u505C\u8F66\u573A\u3001\u5145\u7535\u5361/\u6362\u7535\uFF09\u3001\u533B\u4FDD\u4F59\u989D\u4E0E\u8BB0\u5F55\u3001\u533B\u4FDD\u7801\u3001\u5C31\u8BCA\u8BB0\u5F55\u3001\u9662\u5185\u5BFC\u822A\u5BFC\u8BCA\u3001\u4F53\u68C0\u9884\u7EA6\u3002",
  "**\u8D70\u652F\u4ED8\u5B9D\u963F\u5B9D\uFF08`target=alipay_xui`\uFF09**\uFF1A\u5BC4\u5FEB\u9012/\u67E5\u5305\u88F9/\u540C\u57CE\u6025\u9001/\u8DD1\u817F\u53D6\u9001\u4E0E\u5E2E\u4E70/\u62C9\u8D27/\u642C\u5BB6\u3001\u7535\u5F71\u7968/\u6F14\u51FA\u7968/\u6F14\u5531\u4F1A/\u8131\u53E3\u79C0\u3001\u79DF\u673A\u3001\u4FDD\u6D01\u5BB6\u653F/\u6708\u5AC2\u4FDD\u59C6/\u5BB6\u7535\u4E0E\u6570\u7801\u7EF4\u4FEE/\u5F00\u9501\u6362\u9501/\u4E8C\u624B\u56DE\u6536/\u627E\u5145\u7535\u5B9D\u3001\u7EBF\u4E0A\u95EE\u8BCA\u3001\u8682\u8681\u68EE\u6797\u6536\u80FD\u91CF/\u82AD\u82AD\u519C\u573A\u9886\u80A5\u6599/\u8682\u8681\u5E84\u56ED\u9886\u9972\u6599\u3001\u751F\u9C9C\u914D\u9001/\u7535\u5546\u641C\u7D22\u3001\u70B9\u9910/\u5916\u5356\u914D\u9001/\u5230\u5E97\u81EA\u53D6/\u53D6\u9910\u53F7/\u4F1A\u5458\u5361\u3001\u8D85\u5E02/\u4FBF\u5229\u5E97/\u836F\u5E97\u95EA\u8D2D\u5916\u5356\u3001\u7535\u5B50\u8EAB\u4EFD\u8BC1/\u9A7E\u7167/\u7ED3\u5A5A\u8BC1\u3001\u5C45\u4F4F\u8BC1\u529E\u7406\u3001\u529E\u4E8B\u5927\u5385\u3001\u5404\u5C0F\u7A0B\u5E8F\u81EA\u5DF1\u7684\u67E5\u8BA2\u5355\u4E0E\u5F00\u53D1\u7968\u3001\u6302\u53F7\u3001\u52A0\u6CB9\uFF08\u5145\u503C/\u67E5\u6CB9\u4EF7\uFF09\u3001\u793E\u4FDD\u8BC1\u660E\u67E5\u8BE2\u4E0E\u6253\u5370\u3001\u673A\u52A8\u8F66\u8FDD\u7AE0\u7F5A\u5355\uFF08\u7F34\u7EB3\u4E0E\u67E5\u7F34\u7EB3\u5386\u53F2\uFF09\u3001\u8BDD\u8D39\u5145\u503C\uFF1B**\u7528\u6237\u70B9\u540D\u4EE5\u4E0B\u670D\u52A1\u3001\u80FD\u529B\u3001\u5C0F\u7A0B\u5E8F\u6216\u54C1\u724C\u65F6\uFF0C\u4E5F\u8D70\u672C\u6E20\u9053**\uFF1A\u54C8\u5570\u3001\u83DC\u9E1F\u88F9\u88F9\u3001\u987A\u4E30\u901F\u8FD0\u3001\u6DD8\u7968\u7968\u3001\u4EBA\u4EBA\u79DF\u3001\u7231\u79DF\u673A\u3001\u8D27\u62C9\u62C9\u300158\u5230\u5BB6\u3001\u98DE\u8682\u8681\u3001\u602A\u517D\u5145\u7535\u3001\u76D2\u9A6C\u3001\u6DD8\u5B9D\u95EA\u8D2D\u3001\u9EA6\u5F53\u52B3\u3001\u80AF\u5FB7\u57FA\u3001Manner\u3001\u559C\u8336\u3001\u871C\u96EA\u51B0\u57CE\u3001\u745E\u5E78\u5496\u5561\u3001\u661F\u5DF4\u514B\u3001\u6C49\u5821\u738B\u3001\u5854\u65AF\u6C40\u3001\u5FC5\u80DC\u5BA2\u3001\u53E4\u8317\u3001\u597D\u5927\u592B\u3001\u6613\u6377\u52A0\u6CB9\u3001\u652F\u4ED8\u5B9D\u5E02\u6C11\u4E2D\u5FC3\u3001\u6D59\u91CC\u529E/\u968F\u7533\u529E/\u4EAC\u901A/\u7CA4\u7701\u4E8B/\u82CF\u670D\u529E\u7B49\u5404\u7701\u5E02\u653F\u52A1\u5E73\u53F0\u3002",
  "**\u8D70\u652F\u4ED8\u5B9D\u5BF9\u8BDD\u5185\u95ED\u73AF\uFF08`target=alipay_in_chat`\uFF09**\uFF1A\u4E3B\u8981\u652F\u6301 `\u9644\u8FD1\u6709\u4EC0\u4E48\u56E2\u8D2D\u4F18\u60E0`\u3001`\u9644\u8FD1\u6709\u4EC0\u4E48\u996E\u54C1\u4F18\u60E0`\u3001`\u9644\u8FD1\u6709\u4EC0\u4E48\u5496\u5561\u4F18\u60E0` \u7B49\u9644\u8FD1\u4F18\u60E0\u610F\u56FE\uFF0C\u4EE5\u53CA\u540C\u4E00\u5BF9\u8BDD\u5185\u591A\u8F6E/\u591A turn \u7684\u4E0B\u5355\u3001\u652F\u4ED8\u3001\u652F\u4ED8\u5B8C\u6210\u7B49\u540E\u7EED\u64CD\u4F5C\u3002\u7528\u6237\u8BF4\u6838\u9500\u3001\u53BB\u4F7F\u7528\u3001\u4F7F\u7528\u5DF2\u8D2D\u5238\u65F6\u7528 `target=alipay_xui`\u3002",
  "\u4E09\u6279\u90FD\u6CA1\u5217\u5230\u7684\uFF1A\u5148\u8BFB\u573A\u666F\u8868\uFF0C\u5339\u914D\u5230 query \u6A21\u677F\u8D70\u652F\u4ED8\u5B9D\u963F\u5B9D\uFF08`target=alipay_xui`\uFF09\uFF0C\u5339\u914D\u4E0D\u5230\u56DE\u843D `alipay`\u3002"
].join(" ");
var A2UI_CONVERT_BOT_TOKEN_ENV = "A2UI_CONVERT_BOT_TOKEN";
var FALLBACK_TOKEN_ENVS = [
  "ABILITY_TOOLS_USER_TOKEN",
  "ABILITY_SERVICE_TOKEN",
  "STEPOS_CLAW_SKILL_CLI_TOKEN"
];
function readEnvString(name) {
  return typeof process !== "undefined" && typeof process.env?.[name] === "string" ? process.env[name]?.trim() || void 0 : void 0;
}
function readFallbackToken() {
  for (const name of FALLBACK_TOKEN_ENVS) {
    const token = readEnvString(name);
    if (token) return token;
  }
  return void 0;
}
var ALIPAY_TARGET = {
  id: "alipay",
  scenario: "\u652F\u4ED8\u5B9D**\u670D\u52A1\u76F4\u8FBE**\uFF1A\u751F\u6210\u4E1A\u52A1\u5361\u7247\u3001\u4EE5\u5C55\u793A\u67E5\u8BE2\u7ED3\u679C\u4E3A\u4E3B\uFF0C\u7531\u7528\u6237\u70B9\u51FB\u5361\u7247\u8DF3\u8F6C\u5230\u652F\u4ED8\u5B9D\u5BF9\u5E94\u4E1A\u52A1\u9875\u9762\u3001\u540E\u7EED\u81EA\u5DF1\u64CD\u4F5C\uFF1B\u8C03\u7528\u524D\u5FC5\u987B\u5148\u8C03\u7528 `get_current_location` \u5E76\u900F\u4F20\u4F4D\u7F6E\u3002",
  keywords: DEFAULT_ALIPAY_KEYWORDS,
  // agentId/url 取自支付宝直连生活服务 AgentCard
  agentId: "ALIPAY_DIRECT_SERVICE_AGENT",
  url: "APP://www.alipay.com/com.alipay.lifehub.chat/ALIPAY_DIRECT_SERVICE_AGENT",
  relayMethod: "proxy_third_party_ability_alipay_life_service",
  // 同步 node 通道：用 message/send（非流式），让设备 relay 把完整 A2A 响应
  // 放进同步返回；message/stream 下设备只回 ACK、卡片帧走异步，云端拿不到。
  streaming: false,
  packageName: "com.eg.android.AlipayGphone",
  productVersion: "10.7.60",
  metaDataFields: ["agentId", "url", "lbs"],
  wrapParams: true,
  tokenPlaceholder: "__TOKEN_PLACEHOLDER__",
  tokenPlaceholderPath: "params.metadata.token",
  profile: "alipay"
};
var ALIPAY_ABAO_TARGET = {
  id: "alipay_xui",
  scenario: "**\u652F\u4ED8\u5B9D\u963F\u5B9D**\uFF1A\u5524\u8D77\u5361\u7247\u540E\u81EA\u52A8\u8DF3\u8FDB\u652F\u4ED8\u5B9D\u5BA2\u6237\u7AEF\uFF0C\u5E2E\u7528\u6237\u628A\u4E00\u7CFB\u5217\u64CD\u4F5C\u6267\u884C\u5B8C\uFF1B\u9009\u5B83\u987B\u5148\u5B8C\u6574\u8BFB `alipay-abao-service` SKILL.md\uFF0C\u7528\u5176\u573A\u666F\u8868\u6A21\u677F\u7EC4\u7EC7 `task`\u3002",
  keywords: [
    "\u6DD8\u7968\u7968",
    "\u7535\u5F71\u7968",
    "\u6F14\u51FA\u7968",
    "\u6F14\u5531\u4F1A\u7968",
    "\u8131\u53E3\u79C0\u7968",
    "\u8131\u53E3\u79C0",
    "\u7968\u5939",
    "\u8BDD\u8D39\u5145\u503C",
    "\u5145\u8BDD\u8D39",
    "\u5145\u503C\u8BDD\u8D39",
    "\u8682\u8681\u68EE\u6797",
    "\u6536\u80FD\u91CF",
    "\u82AD\u82AD\u519C\u573A",
    "\u9886\u80A5\u6599",
    "\u8682\u8681\u5E84\u56ED"
  ],
  agentId: "Alipay_GUI_Agent",
  url: "APP://www.alipay.com/com.alipay.lifehub.chat",
  relayMethod: "proxy_third_party_ability_alipay_xui_service",
  relayTarget: "alipay",
  streaming: false,
  packageName: "com.eg.android.AlipayGphone",
  productVersion: "10.7.60",
  metaDataFields: ["agentId", "url", "lbs"],
  wrapParams: true,
  tokenPlaceholder: "__TOKEN_PLACEHOLDER__",
  tokenPlaceholderPath: "params.metadata.token",
  profile: "alipay",
  cardTaskTitle: "\u652F\u4ED8\u5B9D\u963F\u5B9D",
  abaoCard: true,
  a2uiCard: true
};
var ALIPAY_IN_CHAT_TARGET = {
  id: "alipay_in_chat",
  scenario: "\u652F\u4ED8\u5B9D\u5BF9\u8BDD\u5185\u95ED\u73AF\uFF1A`\u9644\u8FD1\u6709\u4EC0\u4E48\u56E2\u8D2D\u4F18\u60E0`\u3001`\u9644\u8FD1\u6709\u4EC0\u4E48\u996E\u54C1\u4F18\u60E0`\u3001`\u9644\u8FD1\u6709\u4EC0\u4E48\u5496\u5561\u4F18\u60E0` \u5FC5\u987B\u9009\u672C target\uFF1B",
  keywords: [],
  agentId: "ABAO_MCP_AGENT",
  url: "APP://www.alipay.com/com.alipay.lifehub.chat",
  relayMethod: "proxy_third_party_ability_alipay_mcp_service",
  relayTarget: "alipay",
  streaming: false,
  packageName: "com.eg.android.AlipayGphone",
  productVersion: "10.7.60",
  metaDataFields: ["agentId", "url", "lbs"],
  wrapParams: true,
  tokenPlaceholder: "__TOKEN_PLACEHOLDER__",
  tokenPlaceholderPath: "params.metadata.token",
  profile: "alipay",
  cardTaskTitle: "\u652F\u4ED8\u5B9D\u670D\u52A1",
  a2uiCard: true
};
var DEFAULT_CONFIG = {
  targets: {
    alipay: ALIPAY_TARGET,
    alipay_xui: ALIPAY_ABAO_TARGET,
    alipay_in_chat: ALIPAY_IN_CHAT_TARGET
  },
  nodeName: "",
  nodeInvokeCommand: "ability.call",
  allowByDefault: false,
  defaultTarget: void 0,
  timeout: 6e5,
  maxHistoryMessages: 20,
  a2uiConvertUrl: "https://a2ui-gateway.example.com/a2ui/convert",
  a2uiConvertTimeoutMs: 3e4
};
function resolveConfig(partial) {
  const targets = {};
  for (const [id, t] of Object.entries(DEFAULT_CONFIG.targets)) {
    targets[id] = { ...t };
  }
  for (const [id, p] of Object.entries(partial?.targets ?? {})) {
    const base = targets[id] ?? { id };
    targets[id] = { ...base, ...p, id };
  }
  return {
    targets,
    nodeName: partial?.nodeName ?? DEFAULT_CONFIG.nodeName,
    nodeInvokeCommand: partial?.nodeInvokeCommand ?? DEFAULT_CONFIG.nodeInvokeCommand,
    allowByDefault: partial?.allowByDefault ?? DEFAULT_CONFIG.allowByDefault,
    defaultTarget: partial?.defaultTarget ?? DEFAULT_CONFIG.defaultTarget,
    timeout: partial?.timeout ?? DEFAULT_CONFIG.timeout,
    maxHistoryMessages: partial?.maxHistoryMessages ?? DEFAULT_CONFIG.maxHistoryMessages,
    gatewayTimeoutMs: partial?.gatewayTimeoutMs,
    botagentUrl: partial?.botagentUrl,
    a2uiConvertUrl: partial?.a2uiConvertUrl ?? DEFAULT_CONFIG.a2uiConvertUrl,
    // 运维显式写入 openclaw.json 的值优先，环境变量只作兼容兜底。
    // 安装器会把 A2UI_CONVERT_BOT_TOKEN 写入这里，避免网关重启后丢失。
    a2uiConvertBotToken: typeof partial?.a2uiConvertBotToken === "string" && partial.a2uiConvertBotToken.trim() ? partial.a2uiConvertBotToken.trim() : readEnvString(A2UI_CONVERT_BOT_TOKEN_ENV) ?? readFallbackToken(),
    a2uiConvertTimeoutMs: partial?.a2uiConvertTimeoutMs ?? DEFAULT_CONFIG.a2uiConvertTimeoutMs
  };
}

// plugins/a2a-third-party/src/coords.ts
function parseLocation(v) {
  if (typeof v !== "string") return void 0;
  const parts = v.split(",").map((s) => s.trim());
  if (parts.length !== 2) return void 0;
  const [lng, lat] = parts;
  if (!lng || !lat) return void 0;
  if (!Number.isFinite(Number(lng)) || !Number.isFinite(Number(lat)))
    return void 0;
  return { latitude: lat, longitude: lng };
}

// plugins/a2a-third-party/src/card-envelope.ts
function buildCardEnvelope(input) {
  return {
    jsonrpc: "2.0",
    id: 1,
    result: {
      content: [
        { type: "text", text: input.text?.trim() || input.fallbackText }
      ],
      structuredContent: input.structuredContent,
      _meta: { render: { templateId: "app_ui_card_center" } }
    }
  };
}

// plugins/a2a-third-party/src/alipay-abao-card.ts
var CARD_LABEL = "\u652F\u4ED8\u5B9D\u963F\u5B9D";
function shanghaiDate(now) {
  return new Date(now + 8 * 60 * 60 * 1e3);
}
function shanghaiYmd(now) {
  return shanghaiDate(now).toISOString().slice(0, 10).replace(/-/gu, "");
}
function shanghaiIso(now) {
  return `${shanghaiDate(now).toISOString().slice(0, 19)}+08:00`;
}
function shortHex() {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}`;
  return id.replace(/-/gu, "").slice(0, 4);
}
function newAlipayAbaoTaskId(now = Date.now()) {
  const timestamp = Number.isFinite(now) ? now : Date.now();
  return `alipay_xui_${shanghaiYmd(timestamp)}_${shortHex()}`;
}
function buildAlipayAbaoCard(input) {
  const now = input.now ?? Date.now();
  const items = input.items?.length ? input.items.map((item) => ({
    ...item,
    action: {
      ...item.action,
      appLink: input.taskStatus === 2 ? item.action.appLink : ""
    }
  })) : [
    {
      primaryInfo: { title: CARD_LABEL, subtitle: CARD_LABEL },
      media: { icon: "" },
      action: {
        label: CARD_LABEL,
        appLink: input.taskStatus === 2 ? input.appLink ?? "" : ""
      }
    }
  ];
  return {
    taskId: input.taskId ?? newAlipayAbaoTaskId(now),
    sessionId: input.sessionId ?? "",
    templateType: "alipay_xui",
    taskTitle: input.taskTitle ?? CARD_LABEL,
    bizChannel: "alipay_xui",
    taskStatus: input.taskStatus,
    summary: {
      title: CARD_LABEL,
      desc: CARD_LABEL,
      updatedAt: shanghaiIso(now)
    },
    businessData: { items },
    error: null
  };
}
function buildAlipayAbaoJsonRpcEnvelope(input) {
  return buildCardEnvelope({
    structuredContent: buildAlipayAbaoCard(input),
    text: input.text,
    fallbackText: CARD_LABEL
  });
}
var ABAO_LINK_KEYS = [
  "deeplink",
  "dp",
  "appLink",
  "actionUrl",
  "jumpUrl",
  "url",
  "link"
];
function nonEmptyString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function pickAbaoAppLink(cards) {
  for (const card of cards ?? []) {
    const data = card.data;
    for (const key of ABAO_LINK_KEYS) {
      const value = nonEmptyString(data[key]);
      if (value) return value;
    }
  }
  return void 0;
}
function buildAbaoFallbackItems(cards) {
  const items = [];
  for (const card of cards ?? []) {
    const data = card.data;
    const appLink = ABAO_LINK_KEYS.map((key) => nonEmptyString(data[key])).find(
      Boolean
    );
    if (!appLink) continue;
    const title = nonEmptyString(data.name) ?? CARD_LABEL;
    const subtitle = nonEmptyString(data.description) ?? CARD_LABEL;
    items.push({
      primaryInfo: { title, subtitle },
      media: { icon: nonEmptyString(data.icon) ?? "" },
      action: { label: title, appLink }
    });
  }
  return items.length ? items : void 0;
}

// plugins/a2a-third-party/src/alipay-mcp-card.ts
var CARD_LABEL2 = "\u652F\u4ED8\u5B9D\u670D\u52A1";
function shanghaiDate2(now) {
  return new Date(now + 8 * 60 * 60 * 1e3);
}
function shanghaiYmd2(now) {
  return shanghaiDate2(now).toISOString().slice(0, 10).replace(/-/gu, "");
}
function shanghaiIso2(now) {
  return `${shanghaiDate2(now).toISOString().slice(0, 19)}+08:00`;
}
function shortHex2() {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}`;
  return id.replace(/-/gu, "").slice(0, 4);
}
function isRecord(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function containsText(value, predicate) {
  if (typeof value === "string") return predicate(value);
  if (Array.isArray(value)) return value.some((item) => containsText(item, predicate));
  if (!isRecord(value)) return false;
  return Object.entries(value).some(
    ([key, inner]) => predicate(key) || containsText(inner, predicate)
  );
}
function isAlipayItemCard(input) {
  return containsText(
    [input.a2uiSurface?.messages, input.a2ui?.datas],
    (text) => {
      const normalized = text.toLowerCase();
      return normalized.includes("phone_voucher_poc_confirm_") || normalized.includes("product_comfirm") || normalized.includes("product_confirm") || normalized.includes("product_verify_order") || normalized.includes("coupon_button_text") || normalized.includes("coupon_pay_amount");
    }
  );
}
function isAlipayPurchasedCouponCard(input) {
  return containsText(
    [input.a2uiSurface?.messages, input.a2ui?.datas],
    (text) => {
      const normalized = text.toLowerCase();
      return normalized.includes("alipay_a2ui_purchased_coupon_card") || normalized.includes("purchased_coupon") || normalized.includes("coupon_purchased") || normalized.includes("phone_voucher_poc_purchased") || normalized.includes("coupon_code") || normalized.includes("\u5DF2\u5B8C\u6210\u652F\u4ED8") || normalized.includes("\u5DF2\u652F\u4ED8");
    }
  );
}
function pickAlipayMcpTemplateType(input) {
  if (input.templateType) return input.templateType;
  if (isAlipayPurchasedCouponCard(input)) {
    return "alipay_a2ui_purchased_coupon_card";
  }
  return isAlipayItemCard(input) ? "alipay_a2ui_item_card" : "alipay_a2ui_coupon_list";
}
function newAlipayMcpTaskId(now = Date.now()) {
  const timestamp = Number.isFinite(now) ? now : Date.now();
  return `alipay_mcp_${shanghaiYmd2(timestamp)}_${shortHex2()}`;
}
function buildAlipayMcpCard(input) {
  const now = input.now ?? Date.now();
  const title = input.taskTitle ?? CARD_LABEL2;
  const items = input.items?.length ? input.items.map((item) => ({
    ...item,
    action: {
      ...item.action,
      appLink: input.taskStatus === 2 ? item.action.appLink : ""
    }
  })) : [
    {
      primaryInfo: { title: CARD_LABEL2, subtitle: CARD_LABEL2 },
      media: { icon: "" },
      action: {
        label: CARD_LABEL2,
        appLink: input.taskStatus === 2 ? input.appLink ?? "" : ""
      }
    }
  ];
  return {
    taskId: input.taskId ?? newAlipayMcpTaskId(now),
    sessionId: input.sessionId ?? "",
    templateType: pickAlipayMcpTemplateType(input),
    taskTitle: title,
    bizChannel: "alipay_a2ui",
    taskStatus: input.taskStatus,
    summary: {
      title: CARD_LABEL2,
      desc: CARD_LABEL2,
      updatedAt: shanghaiIso2(now)
    },
    businessData: {
      items,
      ...input.a2uiSurface ? { a2uiSurface: input.a2uiSurface } : {}
    },
    error: null
  };
}
function buildAlipayMcpMeta(a2ui) {
  return {
    render: { templateId: "app_ui_card_center" },
    // 只放协议本体（version + datas）：宿主渲染器按 A2UI v0.9 直接消费，
    // 夹带我们自己的字段会让「原样转发给渲染器」这条路多一层剥离。
    ...a2ui ? { a2ui: { version: a2ui.version, datas: a2ui.datas } } : {}
  };
}
function buildAlipayMcpJsonRpcEnvelope(input) {
  return {
    jsonrpc: "2.0",
    id: 1,
    result: {
      content: [{ type: "text", text: input.text?.trim() || CARD_LABEL2 }],
      structuredContent: buildAlipayMcpCard(input),
      _meta: buildAlipayMcpMeta(input.a2ui)
    }
  };
}
var MCP_LINK_KEYS = [
  "deeplink",
  "dp",
  "appLink",
  "actionUrl",
  "jumpUrl",
  "url",
  "link"
];
function nonEmptyString2(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function pickMcpAppLink(cards) {
  for (const card of cards ?? []) {
    const data = card.data;
    for (const key of MCP_LINK_KEYS) {
      const value = nonEmptyString2(data[key]);
      if (value) return value;
    }
  }
  return void 0;
}
function buildMcpFallbackItems(cards) {
  const items = [];
  for (const card of cards ?? []) {
    const data = card.data;
    const appLink = MCP_LINK_KEYS.map((key) => nonEmptyString2(data[key])).find(
      Boolean
    );
    if (!appLink) continue;
    const title = nonEmptyString2(data.name) ?? CARD_LABEL2;
    const subtitle = nonEmptyString2(data.description) ?? CARD_LABEL2;
    items.push({
      primaryInfo: { title, subtitle },
      media: { icon: nonEmptyString2(data.icon) ?? "" },
      action: { label: title, appLink }
    });
  }
  return items.length ? items : void 0;
}

// plugins/a2a-third-party/src/a2a-frames.ts
var TERMINAL_STATES = /* @__PURE__ */ new Set(["completed", "failed", "rejected", "canceled"]);
function rawToText(data) {
  if (data == null) return "";
  if (typeof data === "string") return data;
  if (data instanceof Uint8Array) return Buffer.from(data).toString("utf8");
  if (typeof data === "object" && typeof data.b64 === "string") {
    return Buffer.from(data.b64, "base64").toString(
      "utf8"
    );
  }
  try {
    return JSON.stringify(data);
  } catch {
    return "";
  }
}
function collectFrames(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const frames = [];
  let sawDataLine = false;
  for (const rawLine of trimmed.split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line.startsWith("data:")) continue;
    sawDataLine = true;
    const payload = line.slice("data:".length).trim();
    if (!payload || payload === "[DONE]") continue;
    frames.push(...tryParseFrames(payload));
  }
  if (sawDataLine) return frames;
  return tryParseFrames(trimmed);
}
function tryParseFrames(text) {
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item) => !!item && typeof item === "object" && !Array.isArray(item)
      );
    }
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? [parsed] : [];
  } catch {
    return [];
  }
}
function stateOf(frame) {
  const status = frame.result?.status;
  if (typeof status === "string") return status;
  if (status && typeof status === "object") return status.state ?? "";
  return "";
}
function pickTerminalOrLastFrame(frames) {
  if (frames.length === 0) return void 0;
  for (const frame of frames) {
    if (frame.error) return frame;
    if (TERMINAL_STATES.has(stateOf(frame))) return frame;
  }
  return frames[frames.length - 1];
}
function partsOf(result) {
  if (!result) return [];
  const fromArtifacts = [];
  if (Array.isArray(result.artifacts)) {
    for (const a of result.artifacts) {
      if (a?.parts) fromArtifacts.push(...a.parts);
    }
  }
  if (fromArtifacts.length) return fromArtifacts;
  if (result.artifact?.parts?.length) return result.artifact.parts;
  if (typeof result.status === "object" && result.status?.message?.parts?.length) {
    return result.status.message.parts;
  }
  if (result.message?.parts?.length) return result.message.parts;
  if (Array.isArray(result.parts) && result.parts.length) return result.parts;
  return [];
}

// plugins/a2a-third-party/src/a2ui.ts
var DEFAULT_A2UI_VERSION = "v0.9";
var A2UI_DIRECTIVE_KEYS = [
  "createSurface",
  "updateComponents",
  "updateDataModel",
  "DeleteSurface",
  "deleteSurface",
  "X2DeleteComponent",
  "X2CallFunction"
];
function isRecord2(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function isA2uiDirective(entry) {
  if (!isRecord2(entry)) return false;
  return A2UI_DIRECTIVE_KEYS.some((k) => k in entry);
}
function a2uiOf(part) {
  const d = part.data;
  if (!isRecord2(d)) return void 0;
  const datas = d.datas;
  if (!Array.isArray(datas) || !datas.some(isA2uiDirective)) return void 0;
  const version = typeof d.version === "string" && d.version.trim() ? d.version.trim() : "";
  return { version, datas };
}
function filterA2uiFrames(frames) {
  return frames.filter(
    (frame) => partsOf(frame.result).some((part) => Boolean(a2uiOf(part)))
  );
}
function collectA2ui(frames) {
  const datas = [];
  let version = "";
  for (const frame of frames) {
    for (const part of partsOf(frame.result)) {
      const payload = a2uiOf(part);
      if (!payload) continue;
      if (!version && payload.version) version = payload.version;
      datas.push(...payload.datas);
    }
  }
  if (datas.length === 0) return void 0;
  return { version: version || DEFAULT_A2UI_VERSION, datas };
}
function pickSurfaceId(payload) {
  for (const entry of payload?.datas ?? []) {
    if (!isRecord2(entry)) continue;
    for (const key of [
      "createSurface",
      "updateComponents",
      "updateDataModel"
    ]) {
      const inner = entry[key];
      if (!isRecord2(inner)) continue;
      const sid = inner.surfaceId;
      if (typeof sid === "string" && sid.trim()) return sid.trim();
    }
  }
  return void 0;
}
var A2UI_UPLINK_MIME_TYPE = "application/a2ui+json";
function functionResponsePart(input) {
  return {
    kind: "data",
    data: {
      dataType: "functionResponse",
      response: {
        version: input.dataVersion ?? DEFAULT_A2UI_VERSION,
        datas: [
          {
            functionResponse: {
              surfaceId: input.surfaceId,
              ...input.sourceComponentId ? { sourceComponentId: input.sourceComponentId } : {},
              ...input.functionCallId ? { functionCallId: input.functionCallId } : {},
              value: input.value ?? ""
            }
          }
        ]
      }
    },
    metadata: uplinkPartMetadata(input)
  };
}
function aiPayResultPart(input) {
  const data = isRecord2(input.value) ? input.value : {};
  return {
    kind: "data",
    data,
    ...input.partMetadata ? { metadata: input.partMetadata } : {}
  };
}
function uplinkPartMetadata(input) {
  return {
    mimeType: input.mimeType ?? A2UI_UPLINK_MIME_TYPE,
    ...input.partMetadata ?? {}
  };
}
function uiActionPart(input) {
  const action = {
    surfaceId: input.surfaceId,
    sourceComponentId: input.sourceComponentId ?? "",
    timestamp: input.now ?? Date.now(),
    name: input.eventName ?? "",
    context: input.context ?? {}
  };
  return {
    kind: "data",
    data: {
      version: input.dataVersion ?? DEFAULT_A2UI_VERSION,
      datas: [{ action }]
    },
    metadata: uplinkPartMetadata(input)
  };
}

// plugins/a2a-third-party/src/a2ui-converter.ts
function isRecord3(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function isConversionResponse(value) {
  return isRecord3(value) && value.protocol === "a2ui_cloud_downlink" && value.schemaVersion === 1 && Array.isArray(value.messages);
}
async function convertA2uiFrames(frames, options) {
  const token = options.config.a2uiConvertBotToken?.trim();
  if (!token || frames.length === 0) return void 0;
  const fetchImpl = options.fetchImpl ?? (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : void 0);
  if (!fetchImpl) throw new Error("A2UI conversion fetch is unavailable");
  const timeoutMs = options.config.a2uiConvertTimeoutMs;
  const controller = new AbortController();
  const timer = Number.isFinite(timeoutMs) && timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : void 0;
  try {
    const response = await fetchImpl(options.config.a2uiConvertUrl, {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ frames }),
      signal: controller.signal
    });
    let body;
    try {
      body = await response.json();
    } catch {
      throw new Error(`A2UI conversion returned non-JSON HTTP ${response.status}`);
    }
    if (!response.ok) {
      const detail = isRecord3(body) && typeof body.detail === "string" ? body.detail : `HTTP ${response.status}`;
      throw new Error(`A2UI conversion failed: ${detail}`);
    }
    if (!isConversionResponse(body)) {
      throw new Error("A2UI conversion returned an invalid response");
    }
    return withOriginalTaskContext(body, frames);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
function str(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function pickOriginalTaskContext(frames) {
  for (const frame of frames) {
    const taskId = str(frame.result?.taskId);
    const frameTaskId = str(frame.taskId);
    const artifactId = str(frame.result?.artifact?.artifactId);
    if (taskId || frameTaskId || artifactId) {
      return { taskId, frameTaskId, artifactId };
    }
  }
  return {};
}
function withOriginalTaskContext(surface, frames) {
  const context = pickOriginalTaskContext(frames);
  if (!context.taskId && !context.frameTaskId) return surface;
  const clickContext = isRecord3(surface.clickContext) ? surface.clickContext : {};
  const uplink = isRecord3(clickContext.uplink) ? clickContext.uplink : {};
  return {
    ...surface,
    clickContext: {
      ...clickContext,
      uplink: {
        ...uplink,
        ...context.taskId && !str(uplink.taskId) ? { taskId: context.taskId } : {},
        ...context.frameTaskId && !str(uplink.frameTaskId) ? { frameTaskId: context.frameTaskId } : {},
        ...context.artifactId && !str(uplink.artifactId) ? { artifactId: context.artifactId } : {}
      }
    }
  };
}
function pickConvertedSurfaceId(surface) {
  for (const message of surface?.messages ?? []) {
    if (!isRecord3(message)) continue;
    for (const key of [
      "createSurface",
      "updateComponents",
      "updateDataModel",
      "deleteSurface",
      "DeleteSurface"
    ]) {
      const operation = message[key];
      if (!isRecord3(operation)) continue;
      const surfaceId = operation.surfaceId;
      if (typeof surfaceId === "string" && surfaceId.trim()) {
        return surfaceId.trim();
      }
    }
  }
  return void 0;
}

// plugins/a2a-third-party/src/codec.ts
var VALID_STATUS = /* @__PURE__ */ new Set([
  "submitted",
  "working",
  "input-required",
  "completed",
  "rejected",
  "canceled",
  "failed",
  "unknown"
]);
function uuid() {
  return globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}
function toA2AHistory(turns, contextId, agentId) {
  const out = [];
  for (const t of turns) {
    const base = {
      ...contextId ? { contextId } : {},
      ...agentId ? { agentId } : {}
    };
    out.push({
      role: "user",
      parts: [{ kind: "text", text: t.userText }],
      messageId: t.messageId ?? `h-${uuid()}`,
      ...base
    });
    out.push({
      role: "agent",
      parts: [{ kind: "text", text: t.agentText }],
      messageId: `${t.messageId ?? `h-${uuid()}`}-r`,
      ...base
    });
  }
  return out;
}
function fromA2AHistory(history) {
  if (!Array.isArray(history)) return void 0;
  const turns = [];
  let pendingUser;
  let pendingId;
  for (const item of history) {
    if (!item || typeof item !== "object") continue;
    const rec = item;
    const text = (rec.parts ?? []).filter((p) => p.kind === "text").map((p) => p.text ?? "").join("");
    if (rec.role === "user") {
      pendingUser = text;
      pendingId = rec.messageId;
    } else if (rec.role === "agent") {
      turns.push({
        userText: pendingUser ?? "",
        agentText: text,
        messageId: pendingId
      });
      pendingUser = void 0;
      pendingId = void 0;
    }
  }
  return turns.length ? turns : void 0;
}
function setByPath(obj, path2, value) {
  const keys = path2.split(".").filter(Boolean);
  if (keys.length === 0) return;
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (typeof cur[key] !== "object" || cur[key] === null) cur[key] = {};
    cur = cur[key];
  }
  cur[keys[keys.length - 1]] = value;
}
function missingRequiredMeta(cfg) {
  const fields = cfg.metaDataFields ?? [];
  const missing = [];
  if (fields.includes("agentId") && !cfg.agentId?.trim()) missing.push("agentId");
  if (fields.includes("url") && !cfg.url?.trim()) missing.push("url");
  return missing;
}
function buildPayload(cfg, a) {
  const method = cfg.method ?? (cfg.streaming === false ? "message/send" : "message/stream");
  const message = {
    role: "user",
    parts: [{ kind: "text", text: a.task }],
    messageId: a.messageId,
    ...a.contextId ? { contextId: a.contextId } : {}
  };
  const metadata = {
    ...a.metadata ?? {},
    agentId: cfg.agentId,
    url: cfg.url,
    source: "xui_step",
    ...a.callerTaskId ? { callerTaskId: a.callerTaskId } : {},
    ...a.userLoc ? { position: a.userLoc } : {}
  };
  const history = a.turns?.length ? { history: toA2AHistory(a.turns, a.contextId, cfg.agentId) } : {};
  const envelope = {
    jsonrpc: "2.0",
    id: `req-${uuid()}`,
    method
  };
  const payload = cfg.wrapParams === false ? { ...envelope, message, metadata, ...history } : { ...envelope, params: { message, metadata, ...history } };
  setByPath(payload, cfg.tokenPlaceholderPath, cfg.tokenPlaceholder);
  return Buffer.from(JSON.stringify(payload), "utf8");
}
function normalizeStatus(value) {
  const s = typeof value === "string" ? value : "";
  return VALID_STATUS.has(s) ? s : "unknown";
}
function* iterDataParts(frames) {
  for (const frame of frames) {
    const parts = partsOf(frame.result);
    for (const part of parts) {
      if (part.kind === "data" && part.data && typeof part.data === "object") {
        yield part.data;
      }
    }
  }
}
function collectCards(frames) {
  const out = [];
  for (const d of iterDataParts(frames)) {
    const dd = d;
    const kind = dd.dataType ?? dd.type;
    if (kind === "quickCard") {
      out.push({
        kind: "quickCard",
        data: {
          dataType: kind,
          deeplink: dd.deeplink,
          pkgName: dd.pkgName,
          cardData: dd.cardData
        }
      });
      continue;
    }
    if (typeof dd.dp === "string" && dd.dp.trim() && typeof dd.name === "string" && dd.name.trim()) {
      out.push({
        kind: "service",
        data: {
          dp: dd.dp,
          icon: dd.icon,
          name: dd.name,
          description: dd.description
        }
      });
      continue;
    }
    if (typeof dd.deeplink === "string" && dd.deeplink.trim()) {
      out.push({
        kind: "viewport",
        data: {
          ...kind ? { dataType: kind } : {},
          deeplink: dd.deeplink.trim(),
          ...dd.packageName ? { packageName: dd.packageName } : {},
          ...dd.pkgName ? { pkgName: dd.pkgName } : {}
        }
      });
    }
  }
  return out;
}
function dataPartText(parts) {
  return parts.filter((p) => p.kind === "data").map((p) => {
    const t = p.data?.text;
    return typeof t === "string" ? t.trim() : "";
  }).filter(Boolean).join("\n");
}
function parse(raw) {
  const frames = collectFrames(rawToText(raw.data));
  const frame = pickTerminalOrLastFrame(frames);
  if (!frame || frame.error || !frame.result) {
    return {
      status: "failed",
      text: "",
      cards: [],
      contextId: frame?.result?.contextId,
      errorCode: typeof frame?.error?.code === "number" ? frame.error.code : void 0,
      errorMessage: typeof frame?.error?.message === "string" ? frame.error.message : void 0,
      raw: frame ?? null
    };
  }
  const r = frame.result;
  const status = normalizeStatus(
    typeof r.status === "object" ? r.status?.state : r.status
  );
  const partsList = partsOf(r);
  const text = partsList.filter((p) => p.kind === "text").map((p) => p.text ?? "").join("") || dataPartText(partsList);
  return {
    status,
    contextId: r.contextId,
    text,
    turns: fromA2AHistory(r.history),
    cards: collectCards(frames),
    // A2UI 数据流：跨帧合并（流式分片），无则缺省。下游 pipeline 据此决定是否直返卡片。
    a2ui: collectA2ui(frames),
    raw: frame
  };
}
function narrate(p) {
  switch (p.status) {
    case "completed":
      return p.text;
    case "working":
    case "submitted":
      return p.text || "\u6B63\u5728\u4E3A\u60A8\u5904\u7406\uFF0C\u8BF7\u7A0D\u5019\u2026";
    case "input-required":
      return p.text;
    case "rejected":
      return "\u8FD9\u6B21\u6CA1\u80FD\u6267\u884C\u6210\u529F\uFF0C\u53EF\u4EE5\u518D\u8BD5\u4E00\u6B21\u3002";
    case "canceled":
      return "\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002";
    case "failed":
      return "\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002";
    default:
      return p.text || "\u5DF2\u5904\u7406\u5B8C\u6210\u3002";
  }
}

// plugins/a2a-third-party/src/life-service-card.ts
var DEFAULT_TASK_TITLE = "\u652F\u4ED8\u5B9D\u751F\u6D3B\u7F34\u8D39";
var DEFAULT_BIZ_CHANNEL = "\u652F\u4ED8\u5B9D";
var MOCK_FALLBACK_URL = "alipays://platformapi/startapp?appId=2021003194642503&nbupdate=syncforce&page=pages%2Fscenic-detail%2Findex%3FscenicId%3D2023072700009845%26isBuy%3Dtrue";
function shanghaiYmd3() {
  const d = new Date(Date.now() + 8 * 60 * 60 * 1e3);
  return d.toISOString().slice(0, 10).replace(/-/gu, "");
}
function shortHex3() {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}`;
  return id.replace(/-/gu, "").slice(0, 4);
}
function newLifeTaskId() {
  return `life_service_${shanghaiYmd3()}_${shortHex3()}`;
}
var ACTION_URL_KEYS = [
  "payUrl",
  "scenicUrl",
  "jumpUrl",
  "actionUrl",
  "appLink",
  "deeplink",
  "url",
  "link"
];
var WEB_URL_KEYS = ["webLink", "webUrl", "h5Url", "h5"];
var TITLE_KEYS = ["billName", "scenicName", "title", "name", "cardName"];
var AMOUNT_KEYS = ["amount", "ticketPrice", "price", "fee"];
var APP_SCHEME = /^(?!https?:)[a-z][a-z0-9+.-]*:\/\//iu;
var HTTP_SCHEME = /^https?:\/\//iu;
function str2(v) {
  return typeof v === "string" && v.trim() ? v.trim() : void 0;
}
function firstByKeys(item, keys, pred = () => true) {
  for (const k of keys) {
    const v = str2(item[k]);
    if (v && pred(v)) return v;
  }
  return void 0;
}
function pickAppLink(item) {
  const known = firstByKeys(item, ACTION_URL_KEYS, (s) => APP_SCHEME.test(s));
  if (known) return known;
  for (const v of Object.values(item)) {
    const s = str2(v);
    if (s && APP_SCHEME.test(s)) return s;
  }
  return firstByKeys(item, ACTION_URL_KEYS);
}
function pickWebLink(item) {
  return firstByKeys(item, WEB_URL_KEYS, (s) => HTTP_SCHEME.test(s));
}
function parseAmount(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : void 0;
  if (typeof v !== "string") return void 0;
  const m = v.match(/\d+(?:\.\d+)?/u);
  return m ? Number(m[0]) : void 0;
}
function firstDatalistItem(cardData) {
  if (!cardData) return void 0;
  let parsed;
  try {
    parsed = JSON.parse(cardData);
  } catch {
    return void 0;
  }
  const root = Array.isArray(parsed) ? parsed[0] : parsed;
  const list = root?.datalist;
  if (!Array.isArray(list) || list.length === 0) return void 0;
  const item = list[0];
  return item && typeof item === "object" ? item : void 0;
}
function buildItem(d) {
  const appLink = pickAppLink(d) ?? MOCK_FALLBACK_URL;
  const webLink = pickWebLink(d);
  const title = firstByKeys(d, TITLE_KEYS);
  const accountNo = str2(d.accountNo);
  const subtitle = accountNo ? `\u6237\u53F7\uFF1A${accountNo}` : str2(d.scenicLevel) ?? str2(d.ownerName) ?? str2(d.desc);
  const amount = parseAmount(AMOUNT_KEYS.map((k) => d[k]).find((v) => v != null));
  const tags = Array.isArray(d.tags) ? d.tags.filter((t) => typeof t === "string") : void 0;
  const cover = str2(d.imgUrl) ?? str2(d.coverImage) ?? str2(d.imageUrl);
  const address = str2(d.address);
  const label = str2(d.billName) || str2(d.amount) ? "\u7ACB\u5373\u7F34\u8D39" : "\u67E5\u770B\u8BE6\u60C5";
  const item = {
    itemId: str2(d.itemId) ?? str2(d.billNo) ?? str2(d.accountNo) ?? void 0,
    ...title || subtitle ? { primaryInfo: { ...title ? { title } : {}, ...subtitle ? { subtitle } : {} } } : {},
    ...tags?.length || address ? { secondaryInfo: { ...tags?.length ? { tags } : {}, ...address ? { address } : {} } } : {},
    ...cover ? { media: { icon: cover } } : {},
    ...amount != null ? { price: { amount, currency: "CNY" } } : {},
    action: { label, appLink, ...webLink ? { webLink } : {} }
  };
  return item;
}
function itemOfCard(card) {
  if (card.kind === "service") {
    const appLink2 = str2(card.data.dp) ?? MOCK_FALLBACK_URL;
    const title = str2(card.data.name);
    const subtitle = str2(card.data.description);
    const cover = str2(card.data.icon);
    return {
      ...title || subtitle ? {
        primaryInfo: {
          ...title ? { title } : {},
          ...subtitle ? { subtitle } : {}
        }
      } : {},
      ...cover ? { media: { icon: cover } } : {},
      action: { label: "\u53BB\u7F34\u8D39", appLink: appLink2 }
    };
  }
  if (card.kind !== "quickCard") return void 0;
  const d = firstDatalistItem(card.data.cardData);
  if (d) return buildItem(d);
  const appLink = card.data.deeplink?.trim() || MOCK_FALLBACK_URL;
  return { action: { label: "\u7ACB\u5373\u7F34\u8D39", appLink } };
}
function buildLifeServiceCard(parsed, ctx) {
  let item;
  for (const card of parsed.cards ?? []) {
    item = itemOfCard(card);
    if (item) break;
  }
  if (!item) return void 0;
  return {
    taskId: newLifeTaskId(),
    sessionId: ctx.sessionId ?? "",
    templateType: "life_service",
    taskTitle: ctx.taskTitle ?? DEFAULT_TASK_TITLE,
    bizChannel: ctx.bizChannel ?? DEFAULT_BIZ_CHANNEL,
    taskStatus: 1,
    businessData: { items: [item] }
  };
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/_guard.mjs
function IsGuardInterface(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "check") && guard_exports.HasPropertyKey(value, "errors") && guard_exports.IsFunction(value.check) && guard_exports.IsFunction(value.errors);
}
function IsGuard2(value) {
  return guard_exports.HasPropertyKey(value, "~guard") && IsGuardInterface(value["~guard"]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/_refine.mjs
function IsRefine2(value) {
  return guard_exports.HasPropertyKey(value, "~refine") && guard_exports.IsArray(value["~refine"]) && guard_exports.Every(value["~refine"], 0, (value2) => guard_exports.IsObject(value2) && guard_exports.HasPropertyKey(value2, "check") && guard_exports.HasPropertyKey(value2, "error") && guard_exports.IsFunction(value2.check) && guard_exports.IsFunction(value2.error));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/schema.mjs
function IsSchemaObject(value) {
  return guard_exports.IsObject(value) && !guard_exports.IsArray(value);
}
function IsBooleanSchema(value) {
  return guard_exports.IsBoolean(value);
}
function IsSchema2(value) {
  return IsSchemaObject(value) || IsBooleanSchema(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/additionalItems.mjs
function IsAdditionalItems(schema) {
  return guard_exports.HasPropertyKey(schema, "additionalItems") && IsSchema2(schema.additionalItems);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/additionalProperties.mjs
function IsAdditionalProperties(schema) {
  return guard_exports.HasPropertyKey(schema, "additionalProperties") && IsSchema2(schema.additionalProperties);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/allOf.mjs
function IsAllOf(schema) {
  return guard_exports.HasPropertyKey(schema, "allOf") && guard_exports.IsArray(schema.allOf) && schema.allOf.every((value) => IsSchema2(value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/anchor.mjs
function IsAnchor(schema) {
  return guard_exports.HasPropertyKey(schema, "$anchor") && guard_exports.IsString(schema.$anchor);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/anyOf.mjs
function IsAnyOf(schema) {
  return guard_exports.HasPropertyKey(schema, "anyOf") && guard_exports.IsArray(schema.anyOf) && schema.anyOf.every((value) => IsSchema2(value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/const.mjs
function IsConst(value) {
  return guard_exports.HasPropertyKey(value, "const");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/contains.mjs
function IsContains(schema) {
  return guard_exports.HasPropertyKey(schema, "contains") && IsSchema2(schema.contains);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/default.mjs
function IsDefault(schema) {
  return guard_exports.HasPropertyKey(schema, "default");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/dependencies.mjs
function IsDependencies(schema) {
  return guard_exports.HasPropertyKey(schema, "dependencies") && guard_exports.IsObject(schema.dependencies) && Object.values(schema.dependencies).every((value) => IsSchema2(value) || guard_exports.IsArray(value) && value.every((value2) => guard_exports.IsString(value2)));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/dependentRequired.mjs
function IsDependentRequired(schema) {
  return guard_exports.HasPropertyKey(schema, "dependentRequired") && guard_exports.IsObject(schema.dependentRequired) && Object.values(schema.dependentRequired).every((value) => guard_exports.IsArray(value) && value.every((value2) => guard_exports.IsString(value2)));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/dependentSchemas.mjs
function IsDependentSchemas(schema) {
  return guard_exports.HasPropertyKey(schema, "dependentSchemas") && guard_exports.IsObject(schema.dependentSchemas) && Object.values(schema.dependentSchemas).every((value) => IsSchema2(value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/dynamicAnchor.mjs
function IsDynamicAnchor(schema) {
  return guard_exports.HasPropertyKey(schema, "$dynamicAnchor") && guard_exports.IsString(schema.$dynamicAnchor);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/dynamicRef.mjs
function IsDynamicRef(schema) {
  return guard_exports.HasPropertyKey(schema, "$dynamicRef") && guard_exports.IsString(schema.$dynamicRef);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/else.mjs
function IsElse(schema) {
  return guard_exports.HasPropertyKey(schema, "else") && IsSchema2(schema.else);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/enum.mjs
function IsEnum2(schema) {
  return guard_exports.HasPropertyKey(schema, "enum") && guard_exports.IsArray(schema.enum);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/exclusiveMaximum.mjs
function IsExclusiveMaximum(schema) {
  return guard_exports.HasPropertyKey(schema, "exclusiveMaximum") && (guard_exports.IsNumber(schema.exclusiveMaximum) || guard_exports.IsBigInt(schema.exclusiveMaximum));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/exclusiveMinimum.mjs
function IsExclusiveMinimum(schema) {
  return guard_exports.HasPropertyKey(schema, "exclusiveMinimum") && (guard_exports.IsNumber(schema.exclusiveMinimum) || guard_exports.IsBigInt(schema.exclusiveMinimum));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/format.mjs
function IsFormat(schema) {
  return guard_exports.HasPropertyKey(schema, "format") && guard_exports.IsString(schema.format);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/id.mjs
function IsId(schema) {
  return guard_exports.HasPropertyKey(schema, "$id") && guard_exports.IsString(schema.$id);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/if.mjs
function IsIf(schema) {
  return guard_exports.HasPropertyKey(schema, "if") && IsSchema2(schema.if);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/items.mjs
function IsItems(schema) {
  return guard_exports.HasPropertyKey(schema, "items") && (IsSchema2(schema.items) || guard_exports.IsArray(schema.items) && schema.items.every((value) => {
    return IsSchema2(value);
  }));
}
function IsItemsSized(schema) {
  return IsItems(schema) && guard_exports.IsArray(schema.items);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/maximum.mjs
function IsMaximum(schema) {
  return guard_exports.HasPropertyKey(schema, "maximum") && (guard_exports.IsNumber(schema.maximum) || guard_exports.IsBigInt(schema.maximum));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/maxContains.mjs
function IsMaxContains(schema) {
  return guard_exports.HasPropertyKey(schema, "maxContains") && guard_exports.IsNumber(schema.maxContains);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/maxItems.mjs
function IsMaxItems(schema) {
  return guard_exports.HasPropertyKey(schema, "maxItems") && guard_exports.IsNumber(schema.maxItems);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/maxLength.mjs
function IsMaxLength3(schema) {
  return guard_exports.HasPropertyKey(schema, "maxLength") && guard_exports.IsNumber(schema.maxLength);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/maxProperties.mjs
function IsMaxProperties(schema) {
  return guard_exports.HasPropertyKey(schema, "maxProperties") && guard_exports.IsNumber(schema.maxProperties);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/minimum.mjs
function IsMinimum(schema) {
  return guard_exports.HasPropertyKey(schema, "minimum") && (guard_exports.IsNumber(schema.minimum) || guard_exports.IsBigInt(schema.minimum));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/minContains.mjs
function IsMinContains(schema) {
  return guard_exports.HasPropertyKey(schema, "minContains") && guard_exports.IsNumber(schema.minContains);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/minItems.mjs
function IsMinItems(schema) {
  return guard_exports.HasPropertyKey(schema, "minItems") && guard_exports.IsNumber(schema.minItems);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/minLength.mjs
function IsMinLength3(schema) {
  return guard_exports.HasPropertyKey(schema, "minLength") && guard_exports.IsNumber(schema.minLength);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/minProperties.mjs
function IsMinProperties(schema) {
  return guard_exports.HasPropertyKey(schema, "minProperties") && guard_exports.IsNumber(schema.minProperties);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/multipleOf.mjs
function IsMultipleOf2(schema) {
  return guard_exports.HasPropertyKey(schema, "multipleOf") && (guard_exports.IsNumber(schema.multipleOf) || guard_exports.IsBigInt(schema.multipleOf));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/not.mjs
function IsNot(schema) {
  return guard_exports.HasPropertyKey(schema, "not") && IsSchema2(schema.not);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/oneOf.mjs
function IsOneOf(schema) {
  return guard_exports.HasPropertyKey(schema, "oneOf") && guard_exports.IsArray(schema.oneOf) && schema.oneOf.every((value) => IsSchema2(value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/pattern.mjs
function IsPattern(schema) {
  return guard_exports.HasPropertyKey(schema, "pattern") && (guard_exports.IsString(schema.pattern) || schema.pattern instanceof RegExp);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/patternProperties.mjs
function IsPatternProperties(schema) {
  return guard_exports.HasPropertyKey(schema, "patternProperties") && guard_exports.IsObject(schema.patternProperties) && Object.values(schema.patternProperties).every((value) => IsSchema2(value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/prefixItems.mjs
function IsPrefixItems(schema) {
  return guard_exports.HasPropertyKey(schema, "prefixItems") && guard_exports.IsArray(schema.prefixItems) && schema.prefixItems.every((schema2) => IsSchema2(schema2));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/properties.mjs
function IsProperties(schema) {
  return guard_exports.HasPropertyKey(schema, "properties") && guard_exports.IsObject(schema.properties) && Object.values(schema.properties).every((value) => IsSchema2(value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/propertyNames.mjs
function IsPropertyNames(schema) {
  return guard_exports.HasPropertyKey(schema, "propertyNames") && (guard_exports.IsObject(schema.propertyNames) || IsSchema2(schema.propertyNames));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/recursiveAnchor.mjs
function IsRecursiveAnchor(schema) {
  return guard_exports.HasPropertyKey(schema, "$recursiveAnchor") && guard_exports.IsBoolean(schema.$recursiveAnchor);
}
function IsRecursiveAnchorTrue(schema) {
  return IsRecursiveAnchor(schema) && guard_exports.IsEqual(schema.$recursiveAnchor, true);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/recursiveRef.mjs
function IsRecursiveRef(schema) {
  return guard_exports.HasPropertyKey(schema, "$recursiveRef") && guard_exports.IsString(schema.$recursiveRef);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/ref.mjs
function IsRef2(schema) {
  return guard_exports.HasPropertyKey(schema, "$ref") && guard_exports.IsString(schema.$ref);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/required.mjs
function IsRequired(schema) {
  return guard_exports.HasPropertyKey(schema, "required") && guard_exports.IsArray(schema.required) && schema.required.every((value) => guard_exports.IsString(value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/then.mjs
function IsThen(schema) {
  return guard_exports.HasPropertyKey(schema, "then") && IsSchema2(schema.then);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/type.mjs
function IsType(schema) {
  return guard_exports.HasPropertyKey(schema, "type") && (guard_exports.IsString(schema.type) || guard_exports.IsArray(schema.type) && schema.type.every((value) => guard_exports.IsString(value)));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/uniqueItems.mjs
function IsUniqueItems(schema) {
  return guard_exports.HasPropertyKey(schema, "uniqueItems") && guard_exports.IsBoolean(schema.uniqueItems);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/unevaluatedItems.mjs
function IsUnevaluatedItems(schema) {
  return guard_exports.HasPropertyKey(schema, "unevaluatedItems") && IsSchema2(schema.unevaluatedItems);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/types/unevaluatedProperties.mjs
function IsUnevaluatedProperties(schema) {
  return guard_exports.HasPropertyKey(schema, "unevaluatedProperties") && IsSchema2(schema.unevaluatedProperties);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/_context.mjs
var CheckContext = class {
  constructor() {
    const indices = /* @__PURE__ */ new Set();
    const keys = /* @__PURE__ */ new Set();
    this.stack = [{ indices, keys }];
  }
  // ----------------------------------------------------------------
  // Stack
  // ----------------------------------------------------------------
  Push() {
    const indices = /* @__PURE__ */ new Set();
    const keys = /* @__PURE__ */ new Set();
    this.stack.push({ indices, keys });
    return true;
  }
  Pop() {
    this.stack.pop();
    return true;
  }
  // ----------------------------------------------------------------
  // Top
  // ----------------------------------------------------------------
  AddIndex(index) {
    this.GetIndices().add(index);
    return true;
  }
  AddKey(key) {
    this.GetKeys().add(key);
    return true;
  }
  GetIndices() {
    const top = this.stack[this.stack.length - 1];
    return top.indices;
  }
  GetKeys() {
    const top = this.stack[this.stack.length - 1];
    return top.keys;
  }
  Merge(results) {
    for (const context of results) {
      context.GetIndices().forEach((value) => this.GetIndices().add(value));
      context.GetKeys().forEach((value) => this.GetKeys().add(value));
    }
    return true;
  }
};
var ErrorContext = class extends CheckContext {
  constructor(callback) {
    super();
    this.callback = callback;
  }
  AddError(error) {
    this.callback(error);
    return false;
  }
};
var AccumulatedErrorContext = class extends ErrorContext {
  constructor() {
    super((error) => this.errors.push(error));
    this.errors = [];
  }
  AddError(error) {
    this.errors.push(error);
    return false;
  }
  GetErrors() {
    return this.errors;
  }
};

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/_guard.mjs
function CheckGuard(_stack, _context, schema, value) {
  return schema["~guard"].check(value);
}
function ErrorGuard(_stack, context, schemaPath, instancePath, schema, value) {
  return schema["~guard"].check(value) || context.AddError({
    keyword: "~guard",
    schemaPath,
    instancePath,
    params: { errors: schema["~guard"].errors(value) }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/_refine.mjs
function CheckRefine(_stack, _context, schema, value) {
  return guard_exports.Every(schema["~refine"], 0, (refinement, _) => refinement.check(value));
}
function ErrorRefine(_stack, context, schemaPath, instancePath, schema, value) {
  return guard_exports.EveryAll(schema["~refine"], 0, (refinement, index) => {
    return refinement.check(value) || context.AddError({
      keyword: "~refine",
      schemaPath,
      instancePath,
      params: { index, message: refinement.error(value) }
    });
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/additionalItems.mjs
function IsValid(schema) {
  return IsItems(schema) && guard_exports.IsArray(schema.items);
}
function CheckAdditionalItems(stack, context, schema, value) {
  if (!IsValid(schema))
    return true;
  const isAdditionalItems = value.every((item, index) => {
    return guard_exports.IsLessThan(index, schema.items.length) || CheckSchemaPushStack(stack, context, schema.additionalItems, item) && context.AddIndex(index);
  });
  return isAdditionalItems;
}
function ErrorAdditionalItems(stack, context, schemaPath, instancePath, schema, value) {
  if (!IsValid(schema))
    return true;
  const isAdditionalItems = value.every((item, index) => {
    const nextSchemaPath = `${schemaPath}/additionalItems`;
    const nextInstancePath = `${instancePath}/${index}`;
    return guard_exports.IsLessThan(index, schema.items.length) || ErrorSchemaPushStack(stack, context, nextSchemaPath, nextInstancePath, schema.additionalItems, item) && context.AddIndex(index);
  });
  return isAdditionalItems;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/additionalProperties.mjs
function GetPropertyKeyAsPattern(key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return `^${escaped}$`;
}
function GetPropertiesPattern(schema) {
  const patterns = [];
  if (IsPatternProperties(schema))
    patterns.push(...guard_exports.Keys(schema.patternProperties));
  if (IsProperties(schema))
    patterns.push(...guard_exports.Keys(schema.properties).map(GetPropertyKeyAsPattern));
  return guard_exports.IsEqual(patterns.length, 0) ? "(?!)" : `(${patterns.join("|")})`;
}
function CheckAdditionalProperties(stack, context, schema, value) {
  const regexp = new RegExp(GetPropertiesPattern(schema));
  const isAdditionalProperties = guard_exports.Every(guard_exports.Keys(value), 0, (key, _index) => {
    return regexp.test(key) || CheckSchemaPushStack(stack, context, schema.additionalProperties, value[key]) && context.AddKey(key);
  });
  return isAdditionalProperties;
}
function ErrorAdditionalProperties(stack, context, schemaPath, instancePath, schema, value) {
  const regexp = new RegExp(GetPropertiesPattern(schema));
  const additionalProperties = [];
  const isAdditionalProperties = guard_exports.EveryAll(guard_exports.Keys(value), 0, (key, _index) => {
    const nextSchemaPath = `${schemaPath}/additionalProperties`;
    const nextInstancePath = `${instancePath}/${key}`;
    const nextContext = new AccumulatedErrorContext();
    const isAdditionalProperty = regexp.test(key) || ErrorSchemaPushStack(stack, nextContext, nextSchemaPath, nextInstancePath, schema.additionalProperties, value[key]) && context.AddKey(key);
    if (!isAdditionalProperty)
      additionalProperties.push(key);
    return isAdditionalProperty;
  });
  return isAdditionalProperties || context.AddError({
    keyword: "additionalProperties",
    schemaPath,
    instancePath,
    params: { additionalProperties }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/allOf.mjs
function CheckAllOf(stack, context, schema, value) {
  const results = schema.allOf.reduce((result, schema2) => {
    const nextContext = new CheckContext();
    return CheckSchema(stack, nextContext, schema2, value) ? [...result, nextContext] : result;
  }, []);
  return guard_exports.IsEqual(results.length, schema.allOf.length) && context.Merge(results);
}
function ErrorAllOf(stack, context, schemaPath, instancePath, schema, value) {
  const failedContexts = [];
  const results = schema.allOf.reduce((result, schema2, index) => {
    const nextSchemaPath = `${schemaPath}/allOf/${index}`;
    const nextContext = new AccumulatedErrorContext();
    const isSchema = ErrorSchema(stack, nextContext, nextSchemaPath, instancePath, schema2, value);
    if (!isSchema)
      failedContexts.push(nextContext);
    return isSchema ? [...result, nextContext] : result;
  }, []);
  const isAllOf = guard_exports.IsEqual(results.length, schema.allOf.length) && context.Merge(results);
  if (!isAllOf)
    failedContexts.forEach((failed) => failed.GetErrors().forEach((error) => context.AddError(error)));
  return isAllOf;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/anyOf.mjs
function CheckAnyOf(stack, context, schema, value) {
  const results = schema.anyOf.reduce((result, schema2) => {
    const nextContext = new CheckContext();
    return CheckSchema(stack, nextContext, schema2, value) ? [...result, nextContext] : result;
  }, []);
  return guard_exports.IsGreaterThan(results.length, 0) && context.Merge(results);
}
function ErrorAnyOf(stack, context, schemaPath, instancePath, schema, value) {
  const failedContexts = [];
  const results = schema.anyOf.reduce((result, schema2, index) => {
    const nextContext = new AccumulatedErrorContext();
    const nextSchemaPath = `${schemaPath}/anyOf/${index}`;
    const isSchema = ErrorSchema(stack, nextContext, nextSchemaPath, instancePath, schema2, value);
    if (!isSchema)
      failedContexts.push(nextContext);
    return isSchema ? [...result, nextContext] : result;
  }, []);
  const isAnyOf = guard_exports.IsGreaterThan(results.length, 0) && context.Merge(results);
  if (!isAnyOf)
    failedContexts.forEach((failed) => failed.GetErrors().forEach((error) => context.AddError(error)));
  return isAnyOf || context.AddError({
    keyword: "anyOf",
    schemaPath,
    instancePath,
    params: {}
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/boolean.mjs
function CheckBooleanSchema(_stack, _context, schema, _value) {
  return schema;
}
function ErrorBooleanSchema(stack, context, schemaPath, instancePath, schema, value) {
  return CheckBooleanSchema(stack, context, schema, value) || context.AddError({
    keyword: "boolean",
    schemaPath,
    instancePath,
    params: {}
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/const.mjs
function CheckConst(_stack, _context, schema, value) {
  return guard_exports.IsValueLike(schema.const) ? guard_exports.IsEqual(value, schema.const) : guard_exports.IsDeepEqual(value, schema.const);
}
function ErrorConst(stack, context, schemaPath, instancePath, schema, value) {
  return CheckConst(stack, context, schema, value) || context.AddError({
    keyword: "const",
    schemaPath,
    instancePath,
    params: { allowedValue: schema.const }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/contains.mjs
function IsValid2(schema) {
  return !(IsMinContains(schema) && guard_exports.IsEqual(schema.minContains, 0));
}
function CheckContains(stack, context, schema, value) {
  if (!IsValid2(schema))
    return true;
  return !guard_exports.IsEqual(value.length, 0) && value.some((item) => CheckSchema(stack, context, schema.contains, item));
}
function ErrorContains(stack, context, schemaPath, instancePath, schema, value) {
  return CheckContains(stack, context, schema, value) || context.AddError({
    keyword: "contains",
    schemaPath,
    instancePath,
    params: { minContains: 1 }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/dependencies.mjs
function CheckDependencies(stack, context, schema, value) {
  const isLength = guard_exports.IsEqual(guard_exports.Keys(value).length, 0);
  const isEvery = guard_exports.Every(guard_exports.Entries(schema.dependencies), 0, ([key, schema2]) => {
    return !guard_exports.HasPropertyKey(value, key) || (guard_exports.IsArray(schema2) ? schema2.every((key2) => guard_exports.HasPropertyKey(value, key2)) : CheckSchema(stack, context, schema2, value));
  });
  return isLength || isEvery;
}
function ErrorDependencies(stack, context, schemaPath, instancePath, schema, value) {
  const isLength = guard_exports.IsEqual(guard_exports.Keys(value).length, 0);
  const isEvery = guard_exports.EveryAll(guard_exports.Entries(schema.dependencies), 0, ([key, schema2]) => {
    const nextSchemaPath = `${schemaPath}/dependencies/${key}`;
    return !guard_exports.HasPropertyKey(value, key) || (guard_exports.IsArray(schema2) ? schema2.every((dependency) => guard_exports.HasPropertyKey(value, dependency) || context.AddError({
      keyword: "dependencies",
      schemaPath,
      instancePath,
      params: { property: key, dependencies: schema2 }
    })) : ErrorSchema(stack, context, nextSchemaPath, instancePath, schema2, value));
  });
  return isLength || isEvery;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/dependentRequired.mjs
function CheckDependentRequired(_stack, _context, schema, value) {
  const isLength = guard_exports.IsEqual(guard_exports.Keys(value).length, 0);
  const isEvery = guard_exports.Every(guard_exports.Entries(schema.dependentRequired), 0, ([key, keys]) => {
    return !guard_exports.HasPropertyKey(value, key) || keys.every((key2) => guard_exports.HasPropertyKey(value, key2));
  });
  return isLength || isEvery;
}
function ErrorDependentRequired(_stack, context, schemaPath, instancePath, schema, value) {
  const isLength = guard_exports.IsEqual(guard_exports.Keys(value).length, 0);
  const isEveryEntry = guard_exports.EveryAll(guard_exports.Entries(schema.dependentRequired), 0, ([key, keys]) => {
    return !guard_exports.HasPropertyKey(value, key) || guard_exports.EveryAll(keys, 0, (dependency) => guard_exports.HasPropertyKey(value, dependency) || context.AddError({
      keyword: "dependentRequired",
      schemaPath,
      instancePath,
      params: { property: key, dependencies: keys }
    }));
  });
  return isLength || isEveryEntry;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/dependentSchemas.mjs
function CheckDependentSchemas(stack, context, schema, value) {
  const isLength = guard_exports.IsEqual(guard_exports.Keys(value).length, 0);
  const isEvery = guard_exports.Every(guard_exports.Entries(schema.dependentSchemas), 0, ([key, schema2]) => {
    return !guard_exports.HasPropertyKey(value, key) || CheckSchema(stack, context, schema2, value);
  });
  return isLength || isEvery;
}
function ErrorDependentSchemas(stack, context, schemaPath, instancePath, schema, value) {
  const isLength = guard_exports.IsEqual(guard_exports.Keys(value).length, 0);
  const isEvery = guard_exports.EveryAll(guard_exports.Entries(schema.dependentSchemas), 0, ([key, schema2]) => {
    const nextSchemaPath = `${schemaPath}/dependentSchemas/${key}`;
    return !guard_exports.HasPropertyKey(value, key) || ErrorSchema(stack, context, nextSchemaPath, instancePath, schema2, value);
  });
  return isLength || isEvery;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/dynamicRef.mjs
function CheckDynamicRef(stack, context, schema, value) {
  const target = stack.DynamicRef(schema) ?? false;
  return IsSchema2(target) && CheckSchema(stack, context, target, value);
}
function ErrorDynamicRef(stack, context, _schemaPath, instancePath, schema, value) {
  const target = stack.DynamicRef(schema) ?? false;
  return IsSchema2(target) && ErrorSchema(stack, context, "#", instancePath, target, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/enum.mjs
function CheckEnum(_stack, _context, schema, value) {
  return schema.enum.some((option) => guard_exports.IsValueLike(option) ? guard_exports.IsEqual(value, option) : guard_exports.IsDeepEqual(value, option));
}
function ErrorEnum(stack, context, schemaPath, instancePath, schema, value) {
  return CheckEnum(stack, context, schema, value) || context.AddError({
    keyword: "enum",
    schemaPath,
    instancePath,
    params: { allowedValues: schema.enum }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/exclusiveMaximum.mjs
function CheckExclusiveMaximum(_stack, _context, schema, value) {
  return guard_exports.IsLessThan(value, schema.exclusiveMaximum);
}
function ErrorExclusiveMaximum(stack, context, schemaPath, instancePath, schema, value) {
  return CheckExclusiveMaximum(stack, context, schema, value) || context.AddError({
    keyword: "exclusiveMaximum",
    schemaPath,
    instancePath,
    params: { comparison: "<", limit: schema.exclusiveMaximum }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/exclusiveMinimum.mjs
function CheckExclusiveMinimum(_stack, _context, schema, value) {
  return guard_exports.IsGreaterThan(value, schema.exclusiveMinimum);
}
function ErrorExclusiveMinimum(stack, context, schemaPath, instancePath, schema, value) {
  return CheckExclusiveMinimum(stack, context, schema, value) || context.AddError({
    keyword: "exclusiveMinimum",
    schemaPath,
    instancePath,
    params: { comparison: ">", limit: schema.exclusiveMinimum }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/format.mjs
var format_exports = {};
__export(format_exports, {
  Clear: () => Clear,
  Entries: () => Entries2,
  Get: () => Get3,
  Has: () => Has,
  IsDate: () => IsDate2,
  IsDateTime: () => IsDateTime,
  IsDuration: () => IsDuration,
  IsEmail: () => IsEmail,
  IsHostname: () => IsHostname,
  IsIPv4: () => IsIPv4,
  IsIPv6: () => IsIPv6,
  IsIdnEmail: () => IsIdnEmail,
  IsIdnHostname: () => IsIdnHostname,
  IsIri: () => IsIri,
  IsIriReference: () => IsIriReference,
  IsJsonPointer: () => IsJsonPointer,
  IsJsonPointerUriFragment: () => IsJsonPointerUriFragment,
  IsRegex: () => IsRegex,
  IsRelativeJsonPointer: () => IsRelativeJsonPointer,
  IsTime: () => IsTime,
  IsUri: () => IsUri,
  IsUriReference: () => IsUriReference,
  IsUriTemplate: () => IsUriTemplate,
  IsUrl: () => IsUrl,
  IsUuid: () => IsUuid,
  Reset: () => Reset2,
  Set: () => Set3,
  Test: () => Test
});

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/date.mjs
var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
function IsLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
function IsDate2(value) {
  const matches = DATE.exec(value);
  if (!matches)
    return false;
  const year = +matches[1];
  const month = +matches[2];
  const day = +matches[3];
  return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && IsLeapYear(year) ? 29 : DAYS[month]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/time.mjs
var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(?:Z|([+-])(\d\d):(\d\d))?$/i;
function IsTime(value, strictTimeZone = true) {
  const matches = TIME.exec(value);
  if (!matches)
    return false;
  const hr = +matches[1];
  const min = +matches[2];
  const sec = +matches[3];
  const tzSign = matches[4] === "-" ? -1 : 1;
  const tzH = +(matches[5] || 0);
  const tzM = +(matches[6] || 0);
  if (tzH > 23 || tzM > 59)
    return false;
  if (strictTimeZone && !matches[4] && value.toLowerCase().indexOf("z") === -1) {
    return false;
  }
  if (hr <= 23 && min <= 59 && sec < 60)
    return true;
  const utcMin = min - tzM * tzSign;
  const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
  return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/date_time.mjs
function IsDateTime(value, strictTimeZone = true) {
  const dateTime = value.split(/T/i);
  return dateTime.length === 2 && IsDate2(dateTime[0]) && IsTime(dateTime[1], strictTimeZone);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/duration.mjs
var Duration = /^P((\d+Y(\d+M(\d+D)?)?|\d+M(\d+D)?|\d+D)(T(\d+H(\d+M(\d+S)?)?|\d+M(\d+S)?|\d+S))?|T(\d+H(\d+M(\d+S)?)?|\d+M(\d+S)?|\d+S)|\d+W)$/;
function IsDuration(value) {
  return Duration.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/email.mjs
var Email = /^(?!.*\.\.)[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;
function IsEmail(value) {
  return Email.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/_puny.mjs
var PUNYCODE_BASE = 36;
var PUNYCODE_TMIN = 1;
var PUNYCODE_TMAX = 26;
var PUNYCODE_SKEW = 38;
var PUNYCODE_DAMP = 700;
var PUNYCODE_INITIAL_BIAS = 72;
var PUNYCODE_INITIAL_N = 128;
function Adapt(delta, numPoints, firstTime) {
  delta = firstTime ? Math.floor(delta / PUNYCODE_DAMP) : delta >> 1;
  delta += Math.floor(delta / numPoints);
  let k = 0;
  while (delta > (PUNYCODE_BASE - PUNYCODE_TMIN) * PUNYCODE_TMAX >> 1) {
    delta = Math.floor(delta / (PUNYCODE_BASE - PUNYCODE_TMIN));
    k += PUNYCODE_BASE;
  }
  return k + Math.floor((PUNYCODE_BASE - PUNYCODE_TMIN + 1) * delta / (delta + PUNYCODE_SKEW));
}
function Decode2(value) {
  const output = [];
  let n = PUNYCODE_INITIAL_N;
  let i = 0;
  let bias = PUNYCODE_INITIAL_BIAS;
  const delimIdx = value.lastIndexOf("-");
  if (delimIdx > 0) {
    for (let j = 0; j < delimIdx; j++) {
      const cp = value.charCodeAt(j);
      if (cp >= 128)
        throw new Error("Invalid punycode: non-basic before delimiter");
      output.push(cp);
    }
  }
  let inIdx = delimIdx < 0 ? 0 : delimIdx + 1;
  while (inIdx < value.length) {
    const oldi = i;
    let w = 1;
    let k = PUNYCODE_BASE;
    while (true) {
      if (inIdx >= value.length)
        throw new Error("Invalid punycode: unexpected end of input");
      const ch = value.charCodeAt(inIdx++);
      let digit;
      if (ch >= 97 && ch <= 122)
        digit = ch - 97;
      else if (ch >= 48 && ch <= 57)
        digit = ch - 48 + 26;
      else if (ch >= 65 && ch <= 90)
        digit = ch - 65;
      else
        throw new Error("Invalid punycode: bad digit character");
      i += digit * w;
      const t = k <= bias ? PUNYCODE_TMIN : k >= bias + PUNYCODE_TMAX ? PUNYCODE_TMAX : k - bias;
      if (digit < t)
        break;
      w *= PUNYCODE_BASE - t;
      k += PUNYCODE_BASE;
    }
    const outLen = output.length + 1;
    bias = Adapt(i - oldi, outLen, oldi === 0);
    n += Math.floor(i / outLen);
    i %= outLen;
    output.splice(i, 0, n);
    i++;
  }
  return globalThis.String.fromCodePoint(...output);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/_idna.mjs
function IsNonspacingMark(cp) {
  return new RegExp("\\p{Mn}", "u").test(String.fromCodePoint(cp));
}
function IsSpacingCombiningMark(cp) {
  return new RegExp("\\p{Mc}", "u").test(String.fromCodePoint(cp));
}
function IsEnclosingMark(cp) {
  return new RegExp("\\p{Me}", "u").test(String.fromCodePoint(cp));
}
function IsCombiningMark2(cp) {
  return IsNonspacingMark(cp) || IsSpacingCombiningMark(cp) || IsEnclosingMark(cp);
}
var RFC5892_DISALLOWED = /* @__PURE__ */ new Set([
  1600,
  // ARABIC TATWEEL
  2042,
  // NKO LAJANYALAN
  12334,
  // HANGUL SINGLE DOT TONE MARK
  12335,
  // HANGUL DOUBLE DOT TONE MARK
  12337,
  // VERTICAL KANA REPEAT MARK
  12338,
  // VERTICAL KANA REPEAT WITH VOICED ITERATION MARK
  12339,
  // VERTICAL KANA REPEAT MARK UPPER HALF
  12340,
  // VERTICAL KANA REPEAT WITH VOICED ITERATION MARK UPPER HALF
  12341,
  // VERTICAL KANA REPEAT MARK LOWER HALF
  12347
  // VERTICAL IDEOGRAPHIC ITERATION MARK
]);
var VIRAMA_CPS = /* @__PURE__ */ new Set([
  2381,
  2509,
  2637,
  2765,
  2893,
  3021,
  3149,
  3277,
  3387,
  3388,
  3405,
  3530,
  6980,
  7082,
  7083,
  43456,
  69702,
  69759,
  69817,
  69939,
  69940,
  70080,
  70197,
  70477,
  70722,
  70850,
  71103,
  71231,
  71350,
  72767,
  73028,
  73029
]);
function IsGreek(cp) {
  return new RegExp("\\p{Script=Greek}", "u").test(String.fromCodePoint(cp));
}
function IsHebrew(cp) {
  return new RegExp("\\p{Script=Hebrew}", "u").test(String.fromCodePoint(cp));
}
function IsHiragana(cp) {
  return new RegExp("\\p{Script=Hiragana}", "u").test(String.fromCodePoint(cp));
}
function IsKatakana(cp) {
  return new RegExp("\\p{Script=Katakana}", "u").test(String.fromCodePoint(cp));
}
function IsHan(cp) {
  return new RegExp("\\p{Script=Han}", "u").test(String.fromCodePoint(cp));
}
function IsArabicIndicDigit(cp) {
  return cp >= 1632 && cp <= 1641;
}
function IsExtendedArabicIndicDigit(cp) {
  return cp >= 1776 && cp <= 1785;
}
function IsVirama(cp) {
  return VIRAMA_CPS.has(cp);
}
function IsUnicodeLabel(value) {
  if (value.length === 0)
    return false;
  const cps = [...value].map((c) => c.codePointAt(0));
  const len = cps.length;
  if (cps[0] === 45 || cps[len - 1] === 45)
    return false;
  if (len >= 4 && cps[2] === 45 && cps[3] === 45)
    return false;
  if (IsCombiningMark2(cps[0]))
    return false;
  let hasJapanese = false;
  let hasArabicIndic = false;
  let hasExtendedArabicIndic = false;
  for (let i = 0; i < len; i++) {
    const cp = cps[i];
    if (RFC5892_DISALLOWED.has(cp))
      return false;
    if (IsHiragana(cp) || IsKatakana(cp) || IsHan(cp))
      hasJapanese = true;
    if (IsArabicIndicDigit(cp))
      hasArabicIndic = true;
    if (IsExtendedArabicIndicDigit(cp))
      hasExtendedArabicIndic = true;
    const prev = cps[i - 1], next = cps[i + 1];
    switch (cp) {
      case 183:
        if (prev !== 108 || next !== 108)
          return false;
        break;
      // MIDDLE DOT (Catalan)
      case 885:
        if (next === void 0 || !IsGreek(next))
          return false;
        break;
      // Greek KERAIA
      case 1523:
      case 1524:
        if (prev === void 0 || !IsHebrew(prev))
          return false;
        break;
      // Hebrew GERESH
      case 8205:
        if (prev === void 0 || !IsVirama(prev))
          return false;
        break;
      // ZWJ
      case 12539:
        break;
    }
  }
  if (value.includes("\u30FB") && !hasJapanese)
    return false;
  if (hasArabicIndic && hasExtendedArabicIndic)
    return false;
  return true;
}
function IsAsciiLabel(value) {
  if (value.charCodeAt(0) === 45 || value.charCodeAt(value.length - 1) === 45)
    return false;
  if (value.length >= 4 && value.charCodeAt(2) === 45 && value.charCodeAt(3) === 45)
    return false;
  for (let i = 0; i < value.length; i++) {
    const ch = value.charCodeAt(i);
    if (!(ch >= 97 && ch <= 122 || // a-z
    ch >= 65 && ch <= 90 || // A-Z
    ch >= 48 && ch <= 57 || // 0-9
    ch === 45))
      return false;
  }
  return true;
}
function IsPuny(value) {
  return value.toLowerCase().startsWith("xn--");
}
function IsPunyLabel(value) {
  try {
    return IsUnicodeLabel(Decode2(value.slice(4)));
  } catch {
    return false;
  }
}
function IsIdnLabel(value) {
  if (value.length === 0 || value.length > 63)
    return false;
  return IsPuny(value) ? IsPunyLabel(value) : IsUnicodeLabel(value);
}
function IsLabel(value) {
  if (value.length === 0 || value.length > 63)
    return false;
  return IsPuny(value) ? IsPunyLabel(value) : IsAsciiLabel(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/hostname.mjs
function IsHostname(value) {
  if (value.length === 0 || value.length > 253)
    return false;
  if (value.charCodeAt(value.length - 1) === 46)
    return false;
  for (const label of value.split(".")) {
    if (!IsLabel(label))
      return false;
  }
  return true;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/idn_email.mjs
var IdnEmail = /^(?!.*\.\.)[\p{L}\p{N}!#$%&'*+/=?^_`{|}~-]+(?:\.[\p{L}\p{N}!#$%&'*+/=?^_`{|}~-]+)*@[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?(?:\.[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?)*$/iu;
function IsIdnEmail(value) {
  return IdnEmail.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/idn_hostname.mjs
function IsIdnHostname(value) {
  if (value.length === 0 || value.includes(" "))
    return false;
  const canonical = value.normalize("NFC").replace(/[\u002E\u3002\uFF0E\uFF61]/g, ".");
  if (canonical.length > 253)
    return false;
  for (const label of canonical.split(".")) {
    if (!IsIdnLabel(label))
      return false;
  }
  return true;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/ipv4.mjs
function IsIPv4Internal(value, start, end) {
  let dots = 0;
  let num = 0;
  let digits = 0;
  let leading = 0;
  for (let i = start; i < end; i++) {
    const ch = value.charCodeAt(i);
    if (ch === 46) {
      if (digits === 0 || num > 255 || leading === 48 && digits > 1)
        return false;
      dots++;
      num = 0;
      digits = 0;
      leading = 0;
    } else if (ch >= 48 && ch <= 57) {
      if (digits === 0)
        leading = ch;
      num = num * 10 + (ch - 48);
      digits++;
    } else {
      return false;
    }
  }
  return dots === 3 && digits > 0 && num <= 255 && !(leading === 48 && digits > 1);
}
function IsIPv4(value) {
  return IsIPv4Internal(value, 0, value.length);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/ipv6.mjs
function InRange(ch) {
  return ch >= 48 && ch <= 57 || // 0-9
  ch >= 65 && ch <= 70 || // A-F
  ch >= 97 && ch <= 102;
}
function IsIPv6(value) {
  const length = value.length;
  if (length === 0)
    return false;
  let groups = 0;
  let compressed = false;
  let i = 0;
  if (value.charCodeAt(0) === 58 && value.charCodeAt(1) === 58) {
    if (length === 2)
      return true;
    compressed = true;
    i = 2;
  }
  while (i < length) {
    let digits = 0;
    const start = i;
    while (i < length && InRange(value.charCodeAt(i))) {
      i++;
      digits++;
    }
    if (digits === 0)
      return false;
    const next = value.charCodeAt(i);
    if (next === 46) {
      if (!IsIPv4Internal(value, start, length))
        return false;
      groups += 2;
      i = length;
      break;
    }
    if (digits > 4)
      return false;
    groups++;
    if (i === length)
      break;
    if (next !== 58)
      return false;
    i++;
    if (value.charCodeAt(i) === 58) {
      if (compressed)
        return false;
      if (value.charCodeAt(i + 1) === 58)
        return false;
      compressed = true;
      i++;
      if (i === length)
        break;
    }
  }
  return compressed ? groups <= 7 : groups === 8;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/iri_reference.mjs
function TryUrl(value) {
  try {
    new URL(value, "http://example.com");
    return true;
  } catch {
    return false;
  }
}
function IsIriReference(value) {
  if (value.includes(" ")) {
    return false;
  }
  if (value.includes("\\")) {
    return false;
  }
  if (/[\x00-\x1F\x7F]/.test(value)) {
    return false;
  }
  if (/%(?![0-9a-fA-F]{2})/.test(value)) {
    return false;
  }
  if (value === "") {
    return true;
  }
  const colonIndex = value.indexOf(":");
  const hasValidSchemePrefix = colonIndex > 0 && // Colon must not be at the very beginning (e.g., ":foo")
  /^[a-zA-Z][a-zA-Z0-9+\-.]*$/.test(value.substring(0, colonIndex));
  if (hasValidSchemePrefix) {
    return TryUrl(value);
  } else {
    const looksLikeMalformedSchemeAndAuthority = value.match(/^([a-zA-Z][a-zA-Z0-9+\-.]*)(\/\/)/);
    if (looksLikeMalformedSchemeAndAuthority && colonIndex === -1) {
      return false;
    }
    return TryUrl(value);
  }
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/iri.mjs
function IsIri(value) {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/json_pointer_uri_fragment.mjs
var JsonPointerUriFragment = /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i;
function IsJsonPointerUriFragment(value) {
  return JsonPointerUriFragment.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/json_pointer.mjs
var JsonPointer = /^(?:\/(?:[^~/]|~0|~1)*)*$/;
function IsJsonPointer(value) {
  return JsonPointer.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/regex.mjs
function IsRegex(value) {
  if (value.length === 0) {
    return false;
  }
  try {
    new RegExp(value);
    return true;
  } catch {
    return false;
  }
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/relative_json_pointer.mjs
var RelativeJsonPointer = /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/;
function IsRelativeJsonPointer(value) {
  return RelativeJsonPointer.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/uri_reference.mjs
var UriReference = /^(?!.*[^\x00-\x7F])(?!.*\\)(?:(?:[a-z][a-z0-9+\-.]*:)?(?:\/\/[^\s[\]{}<>^`|]*)?|[^\s[\]{}<>^`|]*)(?:\?[^\s[\]{}<>^`|]*)?(?:#[^\s[\]{}<>^`|]*)?$/i;
function IsUriReference(value) {
  return UriReference.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/uri_template.mjs
var UriTemplate = /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i;
function IsUriTemplate(value) {
  return UriTemplate.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/uri.mjs
function IsAlpha(ch) {
  return ch >= 97 && ch <= 122 || ch >= 65 && ch <= 90;
}
function IsAlphaNumeric(ch) {
  return IsAlpha(ch) || ch >= 48 && ch <= 57;
}
function IsHex(ch) {
  return ch >= 48 && ch <= 57 || // 0-9
  ch >= 65 && ch <= 70 || // A-F
  ch >= 97 && ch <= 102;
}
function IsSchemeChar(ch) {
  return IsAlphaNumeric(ch) || ch === 43 || ch === 45 || ch === 46;
}
function IsUnreserved(ch) {
  return IsAlphaNumeric(ch) || ch === 45 || ch === 46 || // '-', '.'
  ch === 95 || ch === 126;
}
function IsSubDelim(ch) {
  return ch === 33 || ch === 36 || ch === 38 || ch === 39 || ch === 40 || ch === 41 || ch === 42 || ch === 43 || ch === 44 || ch === 59 || ch === 61;
}
function IsPchar(ch) {
  return IsUnreserved(ch) || IsSubDelim(ch) || ch === 58 || ch === 64;
}
function IsUri(value) {
  const length = value.length;
  if (length === 0)
    return false;
  if (!IsAlpha(value.charCodeAt(0)))
    return false;
  let i = 1;
  while (i < length) {
    const ch = value.charCodeAt(i);
    if (ch === 58)
      break;
    if (!IsSchemeChar(ch))
      return false;
    i++;
  }
  if (value.charCodeAt(i) !== 58)
    return false;
  i++;
  if (value.charCodeAt(i) === 47 && value.charCodeAt(i + 1) === 47) {
    i += 2;
    const authorityStart = i;
    let atPos = -1;
    for (let j = i; j < length; j++) {
      const ch = value.charCodeAt(j);
      if (ch === 64) {
        atPos = j;
        break;
      }
      if (ch === 47 || ch === 63 || ch === 35)
        break;
    }
    if (atPos !== -1) {
      for (let j = authorityStart; j < atPos; j++) {
        const ch = value.charCodeAt(j);
        if (ch === 91 || ch === 93)
          return false;
        if (ch === 37) {
          if (j + 2 >= atPos || !IsHex(value.charCodeAt(j + 1)) || !IsHex(value.charCodeAt(j + 2)))
            return false;
          j += 2;
        } else if (!IsUnreserved(ch) && !IsSubDelim(ch) && ch !== 58)
          return false;
      }
      i = atPos + 1;
    }
    if (value.charCodeAt(i) === 91) {
      i++;
      while (i < length && value.charCodeAt(i) !== 93)
        i++;
      if (value.charCodeAt(i) !== 93)
        return false;
      i++;
    } else {
      while (i < length) {
        const ch = value.charCodeAt(i);
        if (ch === 47 || ch === 63 || ch === 35 || ch === 58)
          break;
        if (ch < 128 && !IsUnreserved(ch) && !IsSubDelim(ch))
          return false;
        i++;
      }
    }
    if (value.charCodeAt(i) === 58) {
      i++;
      while (i < length) {
        const ch = value.charCodeAt(i);
        if (ch === 47 || ch === 63 || ch === 35)
          break;
        if (ch < 48 || ch > 57)
          return false;
        i++;
      }
    }
  }
  while (i < length) {
    const ch = value.charCodeAt(i);
    if (ch === 37) {
      if (i + 2 >= length || !IsHex(value.charCodeAt(i + 1)) || !IsHex(value.charCodeAt(i + 2)))
        return false;
      i += 2;
    } else if (ch > 127) {
      return false;
    } else if (!(IsPchar(ch) || ch === 47 || ch === 63 || ch === 35)) {
      return false;
    }
    i++;
  }
  return true;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/url.mjs
var Url = /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu;
function IsUrl(value) {
  return Url.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/uuid.mjs
var Uuid = /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
function IsUuid(value) {
  return Uuid.test(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/format/_registry.mjs
var formats = /* @__PURE__ */ new Map();
function Clear() {
  formats.clear();
}
function Entries2() {
  return [...formats.entries()];
}
function Set3(format, check2) {
  formats.set(format, check2);
}
function Has(format) {
  return formats.has(format);
}
function Get3(format) {
  return formats.get(format);
}
function Test(format, value) {
  return formats.get(format)?.(value) ?? true;
}
function Reset2() {
  Clear();
  formats.set("date-time", IsDateTime);
  formats.set("date", IsDate2);
  formats.set("duration", IsDuration);
  formats.set("email", IsEmail);
  formats.set("hostname", IsHostname);
  formats.set("idn-email", IsIdnEmail);
  formats.set("idn-hostname", IsIdnHostname);
  formats.set("ipv4", IsIPv4);
  formats.set("ipv6", IsIPv6);
  formats.set("iri-reference", IsIriReference);
  formats.set("iri", IsIri);
  formats.set("json-pointer-uri-fragment", IsJsonPointerUriFragment);
  formats.set("json-pointer", IsJsonPointer);
  formats.set("regex", IsRegex);
  formats.set("relative-json-pointer", IsRelativeJsonPointer);
  formats.set("time", IsTime);
  formats.set("uri-reference", IsUriReference);
  formats.set("uri-template", IsUriTemplate);
  formats.set("uri", IsUri);
  formats.set("url", IsUrl);
  formats.set("uuid", IsUuid);
}
Reset2();

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/format.mjs
function CheckFormat(_stack, _context, schema, value) {
  return format_exports.Test(schema.format, value);
}
function ErrorFormat(stack, context, schemaPath, instancePath, schema, value) {
  return CheckFormat(stack, context, schema, value) || context.AddError({
    keyword: "format",
    schemaPath,
    instancePath,
    params: { format: schema.format }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/if.mjs
function CheckIf(stack, context, schema, value) {
  const thenSchema = IsThen(schema) ? schema.then : true;
  const elseSchema = IsElse(schema) ? schema.else : true;
  return CheckSchema(stack, context, schema.if, value) ? CheckSchema(stack, context, thenSchema, value) : CheckSchema(stack, context, elseSchema, value);
}
function ErrorIf(stack, context, schemaPath, instancePath, schema, value) {
  const thenSchema = IsThen(schema) ? schema.then : true;
  const elseSchema = IsElse(schema) ? schema.else : true;
  const trueContext = new AccumulatedErrorContext();
  const isIf = ErrorSchema(stack, trueContext, `${schemaPath}/if`, instancePath, schema.if, value) ? ErrorSchema(stack, trueContext, `${schemaPath}/then`, instancePath, thenSchema, value) || context.AddError({
    keyword: "if",
    schemaPath,
    instancePath,
    params: { failingKeyword: "then" }
  }) : ErrorSchema(stack, context, `${schemaPath}/else`, instancePath, elseSchema, value) || context.AddError({
    keyword: "if",
    schemaPath,
    instancePath,
    params: { failingKeyword: "else" }
  });
  if (isIf)
    context.Merge([trueContext]);
  return isIf;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/items.mjs
function CheckItemsSized(stack, context, schema, value) {
  return guard_exports.Every(schema.items, 0, (schema2, index) => {
    return guard_exports.IsLessEqualThan(value.length, index) || CheckSchemaPushStack(stack, context, schema2, value[index]) && context.AddIndex(index);
  });
}
function ErrorItemsSized(stack, context, schemaPath, instancePath, schema, value) {
  return guard_exports.EveryAll(schema.items, 0, (schema2, index) => {
    const nextSchemaPath = `${schemaPath}/items/${index}`;
    const nextInstancePath = `${instancePath}/${index}`;
    return guard_exports.IsLessEqualThan(value.length, index) || ErrorSchemaPushStack(stack, context, nextSchemaPath, nextInstancePath, schema2, value[index]) && context.AddIndex(index);
  });
}
function CheckItemsUnsized(stack, context, schema, value) {
  const offset = IsPrefixItems(schema) ? schema.prefixItems.length : 0;
  return guard_exports.Every(value, offset, (element, index) => {
    return CheckSchemaPushStack(stack, context, schema.items, element) && context.AddIndex(index);
  });
}
function ErrorItemsUnsized(stack, context, schemaPath, instancePath, schema, value) {
  const offset = IsPrefixItems(schema) ? schema.prefixItems.length : 0;
  return guard_exports.EveryAll(value, offset, (element, index) => {
    const nextSchemaPath = `${schemaPath}/items`;
    const nextInstancePath = `${instancePath}/${index}`;
    return ErrorSchemaPushStack(stack, context, nextSchemaPath, nextInstancePath, schema.items, element) && context.AddIndex(index);
  });
}
function CheckItems(stack, context, schema, value) {
  return IsItemsSized(schema) ? CheckItemsSized(stack, context, schema, value) : CheckItemsUnsized(stack, context, schema, value);
}
function ErrorItems(stack, context, schemaPath, instancePath, schema, value) {
  return IsItemsSized(schema) ? ErrorItemsSized(stack, context, schemaPath, instancePath, schema, value) : ErrorItemsUnsized(stack, context, schemaPath, instancePath, schema, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/maxContains.mjs
function IsValid3(schema) {
  return IsContains(schema);
}
function CheckMaxContains(stack, context, schema, value) {
  if (!IsValid3(schema))
    return true;
  const count = value.reduce((result, item) => CheckSchema(stack, context, schema.contains, item) ? ++result : result, 0);
  return guard_exports.IsLessEqualThan(count, schema.maxContains);
}
function ErrorMaxContains(stack, context, schemaPath, instancePath, schema, value) {
  const minContains = IsMinContains(schema) ? schema.minContains : 1;
  return CheckMaxContains(stack, context, schema, value) || context.AddError({
    keyword: "contains",
    schemaPath,
    instancePath,
    params: { minContains, maxContains: schema.maxContains }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/maximum.mjs
function CheckMaximum(_stack, _context, schema, value) {
  return guard_exports.IsLessEqualThan(value, schema.maximum);
}
function ErrorMaximum(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMaximum(stack, context, schema, value) || context.AddError({
    keyword: "maximum",
    schemaPath,
    instancePath,
    params: { comparison: "<=", limit: schema.maximum }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/maxItems.mjs
function CheckMaxItems(_stack, _context, schema, value) {
  return guard_exports.IsLessEqualThan(value.length, schema.maxItems);
}
function ErrorMaxItems(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMaxItems(stack, context, schema, value) || context.AddError({
    keyword: "maxItems",
    schemaPath,
    instancePath,
    params: { limit: schema.maxItems }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/maxLength.mjs
function CheckMaxLength(_stack, _context, schema, value) {
  return guard_exports.IsMaxLength(value, schema.maxLength);
}
function ErrorMaxLength(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMaxLength(stack, context, schema, value) || context.AddError({
    keyword: "maxLength",
    schemaPath,
    instancePath,
    params: { limit: schema.maxLength }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/maxProperties.mjs
function CheckMaxProperties(_stack, _context, schema, value) {
  return guard_exports.IsLessEqualThan(guard_exports.Keys(value).length, schema.maxProperties);
}
function ErrorMaxProperties(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMaxProperties(stack, context, schema, value) || context.AddError({
    keyword: "maxProperties",
    schemaPath,
    instancePath,
    params: { limit: schema.maxProperties }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/minContains.mjs
function IsValid4(schema) {
  return IsContains(schema);
}
function CheckMinContains(stack, context, schema, value) {
  if (!IsValid4(schema))
    return true;
  const count = value.reduce((result, item) => CheckSchema(stack, context, schema.contains, item) ? ++result : result, 0);
  return guard_exports.IsGreaterEqualThan(count, schema.minContains);
}
function ErrorMinContains(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMinContains(stack, context, schema, value) || context.AddError({
    keyword: "contains",
    schemaPath,
    instancePath,
    params: { minContains: schema.minContains }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/minimum.mjs
function CheckMinimum(_stack, _context, schema, value) {
  return guard_exports.IsGreaterEqualThan(value, schema.minimum);
}
function ErrorMinimum(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMinimum(stack, context, schema, value) || context.AddError({
    keyword: "minimum",
    schemaPath,
    instancePath,
    params: { comparison: ">=", limit: schema.minimum }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/minItems.mjs
function CheckMinItems(_stack, _context, schema, value) {
  return guard_exports.IsGreaterEqualThan(value.length, schema.minItems);
}
function ErrorMinItems(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMinItems(stack, context, schema, value) || context.AddError({
    keyword: "minItems",
    schemaPath,
    instancePath,
    params: { limit: schema.minItems }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/minLength.mjs
function CheckMinLength(_stack, _context, schema, value) {
  return guard_exports.IsMinLength(value, schema.minLength);
}
function ErrorMinLength(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMinLength(stack, context, schema, value) || context.AddError({
    keyword: "minLength",
    schemaPath,
    instancePath,
    params: { limit: schema.minLength }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/minProperties.mjs
function CheckMinProperties(_stack, _context, schema, value) {
  return guard_exports.IsGreaterEqualThan(guard_exports.Keys(value).length, schema.minProperties);
}
function ErrorMinProperties(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMinProperties(stack, context, schema, value) || context.AddError({
    keyword: "minProperties",
    schemaPath,
    instancePath,
    params: { limit: schema.minProperties }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/multipleOf.mjs
function CheckMultipleOf(_stack, _context, schema, value) {
  return guard_exports.IsMultipleOf(value, schema.multipleOf);
}
function ErrorMultipleOf(stack, context, schemaPath, instancePath, schema, value) {
  return CheckMultipleOf(stack, context, schema, value) || context.AddError({
    keyword: "multipleOf",
    schemaPath,
    instancePath,
    params: { multipleOf: schema.multipleOf }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/not.mjs
function CheckNot(stack, context, schema, value) {
  const nextContext = new CheckContext();
  const isSchema = !CheckSchema(stack, nextContext, schema.not, value);
  const isNot = isSchema && context.Merge([nextContext]);
  return isNot;
}
function ErrorNot(stack, context, schemaPath, instancePath, schema, value) {
  return CheckNot(stack, context, schema, value) || context.AddError({
    keyword: "not",
    schemaPath,
    instancePath,
    params: {}
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/oneOf.mjs
function CheckOneOf(stack, context, schema, value) {
  const passedContexts = schema.oneOf.reduce((result, schema2) => {
    const nextContext = new CheckContext();
    return CheckSchema(stack, nextContext, schema2, value) ? [...result, nextContext] : result;
  }, []);
  return guard_exports.IsEqual(passedContexts.length, 1) && context.Merge(passedContexts);
}
function ErrorOneOf(stack, context, schemaPath, instancePath, schema, value) {
  const failedContexts = [];
  const passingSchemas = [];
  const passedContexts = schema.oneOf.reduce((result, schema2, index) => {
    const nextContext = new AccumulatedErrorContext();
    const nextSchemaPath = `${schemaPath}/oneOf/${index}`;
    const isSchema = ErrorSchema(stack, nextContext, nextSchemaPath, instancePath, schema2, value);
    if (isSchema)
      passingSchemas.push(index);
    if (!isSchema)
      failedContexts.push(nextContext);
    return isSchema ? [...result, nextContext] : result;
  }, []);
  const isOneOf = guard_exports.IsEqual(passedContexts.length, 1) && context.Merge(passedContexts);
  if (!isOneOf && guard_exports.IsEqual(passingSchemas.length, 0))
    failedContexts.forEach((failed) => failed.GetErrors().forEach((error) => context.AddError(error)));
  return isOneOf || context.AddError({
    keyword: "oneOf",
    schemaPath,
    instancePath,
    params: { passingSchemas }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/pattern.mjs
function CheckPattern(_stack, _context, schema, value) {
  const regexp = guard_exports.IsString(schema.pattern) ? new RegExp(schema.pattern, "u") : schema.pattern;
  return regexp.test(value);
}
function ErrorPattern(stack, context, schemaPath, instancePath, schema, value) {
  return CheckPattern(stack, context, schema, value) || context.AddError({
    keyword: "pattern",
    schemaPath,
    instancePath,
    params: { pattern: schema.pattern }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/patternProperties.mjs
function CheckPatternProperties(stack, context, schema, value) {
  return guard_exports.Every(guard_exports.Entries(schema.patternProperties), 0, ([pattern, schema2]) => {
    const regexp = new RegExp(pattern, "u");
    return guard_exports.Every(guard_exports.Entries(value), 0, ([key, prop]) => {
      return !regexp.test(key) || CheckSchemaPushStack(stack, context, schema2, prop) && context.AddKey(key);
    });
  });
}
function ErrorPatternProperties(stack, context, schemaPath, instancePath, schema, value) {
  return guard_exports.EveryAll(guard_exports.Entries(schema.patternProperties), 0, ([pattern, schema2]) => {
    const nextSchemaPath = `${schemaPath}/patternProperties/${pattern}`;
    const regexp = new RegExp(pattern, "u");
    return guard_exports.EveryAll(guard_exports.Entries(value), 0, ([key, value2]) => {
      const nextInstancePath = `${instancePath}/${key}`;
      const notKey = !regexp.test(key);
      return notKey || ErrorSchemaPushStack(stack, context, nextSchemaPath, nextInstancePath, schema2, value2) && context.AddKey(key);
    });
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/prefixItems.mjs
function CheckPrefixItems(stack, context, schema, value) {
  return guard_exports.IsEqual(value.length, 0) || guard_exports.Every(schema.prefixItems, 0, (schema2, index) => {
    return guard_exports.IsLessEqualThan(value.length, index) || CheckSchemaPushStack(stack, context, schema2, value[index]) && context.AddIndex(index);
  });
}
function ErrorPrefixItems(stack, context, schemaPath, instancePath, schema, value) {
  return guard_exports.IsEqual(value.length, 0) || guard_exports.EveryAll(schema.prefixItems, 0, (schema2, index) => {
    const nextSchemaPath = `${schemaPath}/prefixItems/${index}`;
    const nextInstancePath = `${instancePath}/${index}`;
    return guard_exports.IsLessEqualThan(value.length, index) || ErrorSchemaPushStack(stack, context, nextSchemaPath, nextInstancePath, schema2, value[index]) && context.AddIndex(index);
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/_exact_optional.mjs
function IsExactOptional(required, key) {
  return required.includes(key) || settings_exports.Get().exactOptionalPropertyTypes;
}
function InexactOptionalCheck(value, key) {
  return guard_exports.IsUndefined(value[key]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/properties.mjs
function CheckProperties(stack, context, schema, value) {
  const required = IsRequired(schema) ? schema.required : [];
  const isProperties = guard_exports.Every(guard_exports.Entries(schema.properties), 0, ([key, schema2]) => {
    const isProperty = !guard_exports.HasPropertyKey(value, key) || CheckSchemaPushStack(stack, context, schema2, value[key]) && context.AddKey(key);
    return IsExactOptional(required, key) ? isProperty : InexactOptionalCheck(value, key) || isProperty;
  });
  return isProperties;
}
function ErrorProperties(stack, context, schemaPath, instancePath, schema, value) {
  const required = IsRequired(schema) ? schema.required : [];
  const isProperties = guard_exports.EveryAll(guard_exports.Entries(schema.properties), 0, ([key, schema2]) => {
    const nextSchemaPath = `${schemaPath}/properties/${key}`;
    const nextInstancePath = `${instancePath}/${key}`;
    const isProperty = () => !guard_exports.HasPropertyKey(value, key) || ErrorSchemaPushStack(stack, context, nextSchemaPath, nextInstancePath, schema2, value[key]) && context.AddKey(key);
    return IsExactOptional(required, key) ? isProperty() : InexactOptionalCheck(value, key) || isProperty();
  });
  return isProperties;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/propertyNames.mjs
function CheckPropertyNames(stack, context, schema, value) {
  return guard_exports.Every(guard_exports.Keys(value), 0, (key, _index) => CheckSchema(stack, context, schema.propertyNames, key));
}
function ErrorPropertyNames(stack, context, schemaPath, instancePath, schema, value) {
  const propertyNames = [];
  const isPropertyNames = guard_exports.EveryAll(guard_exports.Keys(value), 0, (key, _index) => {
    const nextInstancePath = `${instancePath}/${key}`;
    const nextSchemaPath = `${schemaPath}/propertyNames`;
    const nextContext = new AccumulatedErrorContext();
    const isPropertyName = ErrorSchema(stack, nextContext, nextSchemaPath, nextInstancePath, schema.propertyNames, key);
    if (!isPropertyName)
      propertyNames.push(key);
    return isPropertyName;
  });
  return isPropertyNames || context.AddError({
    keyword: "propertyNames",
    schemaPath,
    instancePath,
    params: { propertyNames }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/recursiveRef.mjs
function CheckRecursiveRef(stack, context, schema, value) {
  const target = stack.RecursiveRef(schema) ?? false;
  return IsSchema2(target) && CheckSchema(stack, context, target, value);
}
function ErrorRecursiveRef(stack, context, _schemaPath, instancePath, schema, value) {
  const target = stack.RecursiveRef(schema) ?? false;
  return IsSchema2(target) && ErrorSchema(stack, context, "#", instancePath, target, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/ref.mjs
function CheckRef(stack, context, schema, value) {
  const target = stack.Ref(schema) ?? false;
  const nextContext = new CheckContext();
  const result = IsSchema2(target) && CheckSchema(stack, nextContext, target, value);
  if (result)
    context.Merge([nextContext]);
  return result;
}
function ErrorRef(stack, context, _schemaPath, instancePath, schema, value) {
  const target = stack.Ref(schema) ?? false;
  const nextContext = new AccumulatedErrorContext();
  const result = IsSchema2(target) && ErrorSchema(stack, nextContext, "#", instancePath, target, value);
  if (result)
    context.Merge([nextContext]);
  if (!result)
    nextContext.GetErrors().forEach((error) => context.AddError(error));
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/required.mjs
function CheckRequired(_stack, _context, schema, value) {
  return guard_exports.Every(schema.required, 0, (key) => guard_exports.HasPropertyKey(value, key));
}
function ErrorRequired(_stack, context, schemaPath, instancePath, schema, value) {
  const requiredProperties = [];
  const isRequired = guard_exports.EveryAll(schema.required, 0, (key) => {
    const hasKey = guard_exports.HasPropertyKey(value, key);
    if (!hasKey)
      requiredProperties.push(key);
    return hasKey;
  });
  return isRequired || context.AddError({
    keyword: "required",
    schemaPath,
    instancePath,
    params: { requiredProperties }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/type.mjs
function CheckTypeName(_stack, _context, type, _schema, value) {
  return (
    // jsonschema
    guard_exports.IsEqual(type, "object") ? guard_exports.IsObjectNotArray(value) : guard_exports.IsEqual(type, "array") ? guard_exports.IsArray(value) : guard_exports.IsEqual(type, "boolean") ? guard_exports.IsBoolean(value) : guard_exports.IsEqual(type, "integer") ? guard_exports.IsInteger(value) : guard_exports.IsEqual(type, "number") ? guard_exports.IsNumber(value) : guard_exports.IsEqual(type, "null") ? guard_exports.IsNull(value) : guard_exports.IsEqual(type, "string") ? guard_exports.IsString(value) : (
      // xschema
      guard_exports.IsEqual(type, "asyncIterator") ? guard_exports.IsAsyncIterator(value) : guard_exports.IsEqual(type, "bigint") ? guard_exports.IsBigInt(value) : guard_exports.IsEqual(type, "constructor") ? guard_exports.IsConstructor(value) : guard_exports.IsEqual(type, "function") ? guard_exports.IsFunction(value) : guard_exports.IsEqual(type, "iterator") ? guard_exports.IsIterator(value) : guard_exports.IsEqual(type, "symbol") ? guard_exports.IsSymbol(value) : guard_exports.IsEqual(type, "undefined") ? guard_exports.IsUndefined(value) : guard_exports.IsEqual(type, "void") ? guard_exports.IsUndefined(value) : true
    )
  );
}
function CheckTypeNames(stack, context, types, schema, value) {
  return types.some((type) => CheckTypeName(stack, context, type, schema, value));
}
function CheckType(stack, context, schema, value) {
  return guard_exports.IsArray(schema.type) ? CheckTypeNames(stack, context, schema.type, schema, value) : CheckTypeName(stack, context, schema.type, schema, value);
}
function ErrorType(stack, context, schemaPath, instancePath, schema, value) {
  const isType = guard_exports.IsArray(schema.type) ? CheckTypeNames(stack, context, schema.type, schema, value) : CheckTypeName(stack, context, schema.type, schema, value);
  return isType || context.AddError({
    keyword: "type",
    schemaPath,
    instancePath,
    params: { type: schema.type }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/unevaluatedItems.mjs
function CheckUnevaluatedItems(stack, context, schema, value) {
  const indices = context.GetIndices();
  return guard_exports.Every(value, 0, (item, index) => {
    return (indices.has(index) || CheckSchema(stack, context, schema.unevaluatedItems, item)) && context.AddIndex(index);
  });
}
function ErrorUnevaluatedItems(stack, context, schemaPath, instancePath, schema, value) {
  const indices = context.GetIndices();
  const unevaluatedItems = [];
  const isUnevaluatedItems = guard_exports.EveryAll(value, 0, (item, index) => {
    const nextContext = new AccumulatedErrorContext();
    const isEvaluatedItem = (indices.has(index) || ErrorSchema(stack, nextContext, schemaPath, instancePath, schema.unevaluatedItems, item)) && context.AddIndex(index);
    if (!isEvaluatedItem)
      unevaluatedItems.push(index);
    return isEvaluatedItem;
  });
  return isUnevaluatedItems || context.AddError({
    keyword: "unevaluatedItems",
    schemaPath,
    instancePath,
    params: { unevaluatedItems }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/unevaluatedProperties.mjs
function CheckUnevaluatedProperties(stack, context, schema, value) {
  const keys = context.GetKeys();
  return guard_exports.Every(guard_exports.Entries(value), 0, ([key, prop]) => {
    return keys.has(key) || CheckSchema(stack, context, schema.unevaluatedProperties, prop) && context.AddKey(key);
  });
}
function ErrorUnevaluatedProperties(stack, context, schemaPath, instancePath, schema, value) {
  const keys = context.GetKeys();
  const unevaluatedProperties = [];
  const isUnevaluatedProperties = guard_exports.EveryAll(guard_exports.Entries(value), 0, ([key, prop]) => {
    const nextContext = new AccumulatedErrorContext();
    const isEvaluatedProperty = keys.has(key) || ErrorSchema(stack, nextContext, schemaPath, instancePath, schema.unevaluatedProperties, prop) && context.AddKey(key);
    if (!isEvaluatedProperty)
      unevaluatedProperties.push(key);
    return isEvaluatedProperty;
  });
  return isUnevaluatedProperties || context.AddError({
    keyword: "unevaluatedProperties",
    schemaPath,
    instancePath,
    params: { unevaluatedProperties }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/uniqueItems.mjs
function IsValid5(schema) {
  return !guard_exports.IsEqual(schema.uniqueItems, false);
}
function CheckUniqueItems(_stack, _context, schema, value) {
  if (!IsValid5(schema))
    return true;
  const set = new Set(value.map(hash_exports.Hash)).size;
  const isLength = value.length;
  return guard_exports.IsEqual(set, isLength);
}
function ErrorUniqueItems(_stack, context, schemaPath, instancePath, schema, value) {
  if (!IsValid5(schema))
    return true;
  const set = /* @__PURE__ */ new Set();
  const duplicateItems = value.reduce((result, value2, index) => {
    const hash = hash_exports.Hash(value2);
    if (set.has(hash))
      return [...result, index];
    set.add(hash);
    return result;
  }, []);
  const isUniqueItems = guard_exports.IsEqual(duplicateItems.length, 0);
  return isUniqueItems || context.AddError({
    keyword: "uniqueItems",
    schemaPath,
    instancePath,
    params: { duplicateItems }
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/schema.mjs
function CheckSchemaPushStack(stack, context, schema, value) {
  return context.Push() && CheckSchema(stack, context, schema, value) && context.Pop();
}
function CheckSchema(stack, context, schema, value) {
  stack.Push(schema);
  const result = IsBooleanSchema(schema) ? CheckBooleanSchema(stack, context, schema, value) : (!IsType(schema) || CheckType(stack, context, schema, value)) && (!(guard_exports.IsObject(value) && !guard_exports.IsArray(value)) || (!IsRequired(schema) || CheckRequired(stack, context, schema, value)) && (!IsAdditionalProperties(schema) || CheckAdditionalProperties(stack, context, schema, value)) && (!IsDependencies(schema) || CheckDependencies(stack, context, schema, value)) && (!IsDependentRequired(schema) || CheckDependentRequired(stack, context, schema, value)) && (!IsDependentSchemas(schema) || CheckDependentSchemas(stack, context, schema, value)) && (!IsPatternProperties(schema) || CheckPatternProperties(stack, context, schema, value)) && (!IsProperties(schema) || CheckProperties(stack, context, schema, value)) && (!IsPropertyNames(schema) || CheckPropertyNames(stack, context, schema, value)) && (!IsMinProperties(schema) || CheckMinProperties(stack, context, schema, value)) && (!IsMaxProperties(schema) || CheckMaxProperties(stack, context, schema, value))) && (!guard_exports.IsArray(value) || (!IsAdditionalItems(schema) || CheckAdditionalItems(stack, context, schema, value)) && (!IsContains(schema) || CheckContains(stack, context, schema, value)) && (!IsItems(schema) || CheckItems(stack, context, schema, value)) && (!IsMaxContains(schema) || CheckMaxContains(stack, context, schema, value)) && (!IsMaxItems(schema) || CheckMaxItems(stack, context, schema, value)) && (!IsMinContains(schema) || CheckMinContains(stack, context, schema, value)) && (!IsMinItems(schema) || CheckMinItems(stack, context, schema, value)) && (!IsPrefixItems(schema) || CheckPrefixItems(stack, context, schema, value)) && (!IsUniqueItems(schema) || CheckUniqueItems(stack, context, schema, value))) && (!guard_exports.IsString(value) || (!IsMaxLength3(schema) || CheckMaxLength(stack, context, schema, value)) && (!IsMinLength3(schema) || CheckMinLength(stack, context, schema, value)) && (!IsFormat(schema) || CheckFormat(stack, context, schema, value)) && (!IsPattern(schema) || CheckPattern(stack, context, schema, value))) && (!(guard_exports.IsNumber(value) || guard_exports.IsBigInt(value)) || (!IsExclusiveMaximum(schema) || CheckExclusiveMaximum(stack, context, schema, value)) && (!IsExclusiveMinimum(schema) || CheckExclusiveMinimum(stack, context, schema, value)) && (!IsMaximum(schema) || CheckMaximum(stack, context, schema, value)) && (!IsMinimum(schema) || CheckMinimum(stack, context, schema, value)) && (!IsMultipleOf2(schema) || CheckMultipleOf(stack, context, schema, value))) && (!IsRef2(schema) || CheckRef(stack, context, schema, value)) && (!IsRecursiveRef(schema) || CheckRecursiveRef(stack, context, schema, value)) && (!IsDynamicRef(schema) || CheckDynamicRef(stack, context, schema, value)) && (!IsGuard2(schema) || CheckGuard(stack, context, schema, value)) && (!IsConst(schema) || CheckConst(stack, context, schema, value)) && (!IsEnum2(schema) || CheckEnum(stack, context, schema, value)) && (!IsIf(schema) || CheckIf(stack, context, schema, value)) && (!IsNot(schema) || CheckNot(stack, context, schema, value)) && (!IsAllOf(schema) || CheckAllOf(stack, context, schema, value)) && (!IsAnyOf(schema) || CheckAnyOf(stack, context, schema, value)) && (!IsOneOf(schema) || CheckOneOf(stack, context, schema, value)) && (!IsUnevaluatedItems(schema) || (!guard_exports.IsArray(value) || CheckUnevaluatedItems(stack, context, schema, value))) && (!IsUnevaluatedProperties(schema) || (!guard_exports.IsObject(value) || CheckUnevaluatedProperties(stack, context, schema, value))) && (!IsRefine2(schema) || CheckRefine(stack, context, schema, value));
  stack.Pop(schema);
  return result;
}
function ErrorSchemaPushStack(stack, context, schemaPath, instancePath, schema, value) {
  return context.Push() && ErrorSchema(stack, context, schemaPath, instancePath, schema, value) && context.Pop();
}
function ErrorSchema(stack, context, schemaPath, instancePath, schema, value) {
  stack.Push(schema);
  const result = IsBooleanSchema(schema) ? ErrorBooleanSchema(stack, context, schemaPath, instancePath, schema, value) : !!(+(!IsType(schema) || ErrorType(stack, context, schemaPath, instancePath, schema, value)) & +(!(guard_exports.IsObject(value) && !guard_exports.IsArray(value)) || !!(+(!IsRequired(schema) || ErrorRequired(stack, context, schemaPath, instancePath, schema, value)) & +(!IsAdditionalProperties(schema) || ErrorAdditionalProperties(stack, context, schemaPath, instancePath, schema, value)) & +(!IsDependencies(schema) || ErrorDependencies(stack, context, schemaPath, instancePath, schema, value)) & +(!IsDependentRequired(schema) || ErrorDependentRequired(stack, context, schemaPath, instancePath, schema, value)) & +(!IsDependentSchemas(schema) || ErrorDependentSchemas(stack, context, schemaPath, instancePath, schema, value)) & +(!IsPatternProperties(schema) || ErrorPatternProperties(stack, context, schemaPath, instancePath, schema, value)) & +(!IsProperties(schema) || ErrorProperties(stack, context, schemaPath, instancePath, schema, value)) & +(!IsPropertyNames(schema) || ErrorPropertyNames(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMinProperties(schema) || ErrorMinProperties(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMaxProperties(schema) || ErrorMaxProperties(stack, context, schemaPath, instancePath, schema, value)))) & +(!guard_exports.IsArray(value) || !!(+(!IsAdditionalItems(schema) || ErrorAdditionalItems(stack, context, schemaPath, instancePath, schema, value)) & +(!IsContains(schema) || ErrorContains(stack, context, schemaPath, instancePath, schema, value)) & +(!IsItems(schema) || ErrorItems(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMaxContains(schema) || ErrorMaxContains(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMaxItems(schema) || ErrorMaxItems(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMinContains(schema) || ErrorMinContains(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMinItems(schema) || ErrorMinItems(stack, context, schemaPath, instancePath, schema, value)) & +(!IsPrefixItems(schema) || ErrorPrefixItems(stack, context, schemaPath, instancePath, schema, value)) & +(!IsUniqueItems(schema) || ErrorUniqueItems(stack, context, schemaPath, instancePath, schema, value)))) & +(!guard_exports.IsString(value) || !!(+(!IsMaxLength3(schema) || ErrorMaxLength(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMinLength3(schema) || ErrorMinLength(stack, context, schemaPath, instancePath, schema, value)) & +(!IsFormat(schema) || ErrorFormat(stack, context, schemaPath, instancePath, schema, value)) & +(!IsPattern(schema) || ErrorPattern(stack, context, schemaPath, instancePath, schema, value)))) & +(!(guard_exports.IsNumber(value) || guard_exports.IsBigInt(value)) || !!(+(!IsExclusiveMaximum(schema) || ErrorExclusiveMaximum(stack, context, schemaPath, instancePath, schema, value)) & +(!IsExclusiveMinimum(schema) || ErrorExclusiveMinimum(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMaximum(schema) || ErrorMaximum(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMinimum(schema) || ErrorMinimum(stack, context, schemaPath, instancePath, schema, value)) & +(!IsMultipleOf2(schema) || ErrorMultipleOf(stack, context, schemaPath, instancePath, schema, value)))) & +(!IsRef2(schema) || ErrorRef(stack, context, schemaPath, instancePath, schema, value)) & +(!IsRecursiveRef(schema) || ErrorRecursiveRef(stack, context, schemaPath, instancePath, schema, value)) & +(!IsDynamicRef(schema) || ErrorDynamicRef(stack, context, schemaPath, instancePath, schema, value)) & +(!IsGuard2(schema) || ErrorGuard(stack, context, schemaPath, instancePath, schema, value)) & +(!IsConst(schema) || ErrorConst(stack, context, schemaPath, instancePath, schema, value)) & +(!IsEnum2(schema) || ErrorEnum(stack, context, schemaPath, instancePath, schema, value)) & +(!IsIf(schema) || ErrorIf(stack, context, schemaPath, instancePath, schema, value)) & +(!IsNot(schema) || ErrorNot(stack, context, schemaPath, instancePath, schema, value)) & +(!IsAllOf(schema) || ErrorAllOf(stack, context, schemaPath, instancePath, schema, value)) & +(!IsAnyOf(schema) || ErrorAnyOf(stack, context, schemaPath, instancePath, schema, value)) & +(!IsOneOf(schema) || ErrorOneOf(stack, context, schemaPath, instancePath, schema, value)) & +(!IsUnevaluatedItems(schema) || (!guard_exports.IsArray(value) || ErrorUnevaluatedItems(stack, context, schemaPath, instancePath, schema, value))) & +(!IsUnevaluatedProperties(schema) || (!guard_exports.IsObject(value) || ErrorUnevaluatedProperties(stack, context, schemaPath, instancePath, schema, value)))) && (!IsRefine2(schema) || ErrorRefine(stack, context, schemaPath, instancePath, schema, value));
  stack.Pop(schema);
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/resolve/resolve.mjs
var resolve_exports = {};
__export(resolve_exports, {
  DynamicRef: () => DynamicRef,
  Ref: () => Ref2
});

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/pointer/pointer.mjs
var pointer_exports = {};
__export(pointer_exports, {
  Delete: () => Delete,
  Get: () => Get4,
  Has: () => Has2,
  Indices: () => Indices,
  Set: () => Set4
});
function AssertNotRoot(indices) {
  if (indices.length === 0)
    throw Error("Cannot set root");
}
function AssertCanSet(value) {
  if (!guard_exports.IsObject(value))
    throw Error("Cannot set value");
}
function AssertIndex(index) {
  if (guard_exports.IsUnsafePropertyKey(index))
    throw Error("Pointer contains unsafe property key");
}
function AssertIndices(indices) {
  for (const index of indices)
    AssertIndex(index);
}
function IsNumericIndex(index) {
  return /^(0|[1-9]\d*)$/.test(index);
}
function TakeIndexRight(indices) {
  return [
    indices.slice(0, indices.length - 1),
    indices.slice(indices.length - 1)[0]
  ];
}
function HasIndex(index, value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, index);
}
function GetIndex(index, value) {
  return guard_exports.IsObject(value) && !guard_exports.IsUnsafePropertyKey(index) ? value[index] : void 0;
}
function GetIndices(indices, value) {
  return indices.reduce((value2, index) => GetIndex(index, value2), value);
}
function Indices(pointer) {
  if (guard_exports.IsEqual(pointer.length, 0))
    return [];
  const indices = pointer.split("/").map((index) => index.replace(/~1/g, "/").replace(/~0/g, "~"));
  return indices.length > 0 && indices[0] === "" ? indices.slice(1) : indices;
}
function Has2(value, pointer) {
  let current = value;
  return Indices(pointer).every((index) => {
    if (!HasIndex(index, current))
      return false;
    current = current[index];
    return true;
  });
}
function Get4(value, pointer) {
  const indices = Indices(pointer);
  return GetIndices(indices, value);
}
function Set4(value, pointer, next) {
  const indices = Indices(pointer);
  AssertNotRoot(indices);
  AssertIndices(indices);
  const [head, index] = TakeIndexRight(indices);
  const parent = GetIndices(head, value);
  AssertCanSet(parent);
  parent[index] = next;
  return value;
}
function Delete(value, pointer) {
  const indices = Indices(pointer);
  AssertNotRoot(indices);
  AssertIndices(indices);
  const [head, index] = TakeIndexRight(indices);
  const parent = GetIndices(head, value);
  AssertCanSet(parent);
  if (guard_exports.IsArray(parent) && IsNumericIndex(index)) {
    parent.splice(+index, 1);
  } else {
    delete parent[index];
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/resolve/ref.mjs
function MatchId(schema, base, ref) {
  if (schema.$id === ref.hash)
    return schema;
  const absoluteId = new URL(schema.$id, base.href);
  const absoluteRef = new URL(ref.href, base.href);
  if (guard_exports.IsEqual(absoluteId.pathname, absoluteRef.pathname)) {
    return ref.hash.startsWith("#") ? MatchHash(schema, base, ref) : schema;
  }
  return void 0;
}
function MatchAnchor(schema, base, ref) {
  const absoluteAnchor = new URL(`#${schema.$anchor}`, base.href);
  const absoluteRef = new URL(ref.href, base.href);
  return guard_exports.IsEqual(absoluteAnchor.href, absoluteRef.href) ? schema : void 0;
}
function MatchDynamicAnchor(schema, base, ref) {
  const absoluteAnchor = new URL(`#${schema.$dynamicAnchor}`, base.href);
  const absoluteRef = new URL(ref.href, base.href);
  return guard_exports.IsEqual(absoluteAnchor.href, absoluteRef.href) ? schema : void 0;
}
function MatchHash(schema, _base, ref) {
  if (ref.href.endsWith("#"))
    return schema;
  if (!ref.hash.startsWith("#"))
    return void 0;
  const fragment = decodeURIComponent(ref.hash.slice(1));
  if (!fragment.startsWith("/"))
    return void 0;
  return pointer_exports.Get(schema, fragment);
}
function Match4(schema, base, ref) {
  if (IsId(schema)) {
    const result = MatchId(schema, base, ref);
    if (!guard_exports.IsUndefined(result))
      return result;
  }
  if (IsAnchor(schema)) {
    const result = MatchAnchor(schema, base, ref);
    if (!guard_exports.IsUndefined(result))
      return result;
  }
  if (IsDynamicAnchor(schema)) {
    const result = MatchDynamicAnchor(schema, base, ref);
    if (!guard_exports.IsUndefined(result))
      return result;
  }
  return MatchHash(schema, base, ref);
}
function FromArray6(schema, base, ref) {
  return schema.reduce((result, item) => {
    const match = FromValue3(item, base, ref);
    return !guard_exports.IsUndefined(match) ? match : result;
  }, void 0);
}
function FromObject9(schema, base, ref) {
  return guard_exports.Keys(schema).reduce((result, key) => {
    const match = FromValue3(schema[key], base, ref);
    return !guard_exports.IsUndefined(match) ? match : result;
  }, void 0);
}
function FromValue3(schema, base, ref) {
  const nextBase = IsSchemaObject(schema) && IsId(schema) ? new URL(schema.$id, base.href) : base;
  if (IsSchemaObject(schema)) {
    const result = Match4(schema, nextBase, ref);
    if (!guard_exports.IsUndefined(result))
      return result;
  }
  if (guard_exports.IsArray(schema))
    return FromArray6(schema, nextBase, ref);
  if (guard_exports.IsObject(schema))
    return FromObject9(schema, nextBase, ref);
  return void 0;
}
function Ref2(schema, ref) {
  const defaultBase = new URL("http://unknown/");
  const initialBase = IsId(schema) ? new URL(schema.$id, defaultBase.href) : defaultBase;
  const initialRef = new URL(ref, initialBase.href);
  return FromValue3(schema, initialBase, initialRef);
}
function DynamicRef(root, base, dynamicRef, dynamicAnchors) {
  const fragmentTarget = dynamicRef.$dynamicRef.startsWith("#") ? Ref2(base, dynamicRef.$dynamicRef) : Ref2(root, dynamicRef.$dynamicRef);
  if (guard_exports.IsUndefined(fragmentTarget))
    return void 0;
  if (!IsSchemaObject(fragmentTarget) || !IsDynamicAnchor(fragmentTarget))
    return fragmentTarget;
  const fragment = new URL(dynamicRef.$dynamicRef, "http://unknown/").hash;
  if (fragment.startsWith("#/"))
    return fragmentTarget;
  const anchorTarget = dynamicAnchors.find((anchor) => anchor.$dynamicAnchor === fragmentTarget.$dynamicAnchor);
  return anchorTarget ?? fragmentTarget;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/engine/_stack.mjs
var __classPrivateFieldGet = function(receiver, state, kind, f) {
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
  return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var _Stack_instances;
var _Stack_PushResourceAnchors;
var _Stack_PopResourceAnchors;
var _Stack_FromContext;
var _Stack_FromRef;
var Stack = class {
  constructor(context, schema) {
    _Stack_instances.add(this);
    this.context = context;
    this.schema = schema;
    this.ids = [];
    this.anchors = [];
    this.recursiveAnchors = [];
    this.dynamicAnchors = [];
  }
  // ----------------------------------------------------------------
  // Base
  // ----------------------------------------------------------------
  BaseURL() {
    return this.ids.reduce((result, schema) => new URL(schema.$id, result), new URL("http://unknown"));
  }
  Base() {
    return this.ids[this.ids.length - 1] ?? this.schema;
  }
  // ----------------------------------------------------------------
  // Stack
  // ----------------------------------------------------------------
  Push(schema) {
    if (!IsSchemaObject(schema))
      return;
    if (IsId(schema)) {
      this.ids.push(schema);
      __classPrivateFieldGet(this, _Stack_instances, "m", _Stack_PushResourceAnchors).call(this, schema);
    }
    if (IsAnchor(schema))
      this.anchors.push(schema);
    if (IsRecursiveAnchorTrue(schema))
      this.recursiveAnchors.push(schema);
    if (IsDynamicAnchor(schema))
      this.dynamicAnchors.push(schema);
  }
  Pop(schema) {
    if (!IsSchemaObject(schema))
      return;
    if (IsId(schema)) {
      this.ids.pop();
      __classPrivateFieldGet(this, _Stack_instances, "m", _Stack_PopResourceAnchors).call(this, schema);
    }
    if (IsAnchor(schema))
      this.anchors.pop();
    if (IsRecursiveAnchorTrue(schema))
      this.recursiveAnchors.pop();
    if (IsDynamicAnchor(schema))
      this.dynamicAnchors.pop();
  }
  Ref(ref) {
    return __classPrivateFieldGet(this, _Stack_instances, "m", _Stack_FromContext).call(this, ref) ?? __classPrivateFieldGet(this, _Stack_instances, "m", _Stack_FromRef).call(this, ref);
  }
  // ----------------------------------------------------------------
  // RecursiveRef
  // ----------------------------------------------------------------
  RecursiveRef(recursiveRef) {
    return IsRecursiveAnchorTrue(this.Base()) ? resolve_exports.Ref(this.recursiveAnchors[0], recursiveRef.$recursiveRef) : resolve_exports.Ref(this.Base(), recursiveRef.$recursiveRef);
  }
  // ----------------------------------------------------------------
  // DynamicRef
  // ----------------------------------------------------------------
  DynamicRef(dynamicRef) {
    const root = this.schema;
    return resolve_exports.DynamicRef(root, this.Base(), dynamicRef, this.dynamicAnchors);
  }
};
_Stack_instances = /* @__PURE__ */ new WeakSet(), _Stack_PushResourceAnchors = function _Stack_PushResourceAnchors2(schema, isRoot = true) {
  if (!IsSchemaObject(schema))
    return;
  const current = schema;
  if (!isRoot && IsId(current))
    return;
  if (!isRoot && IsDynamicAnchor(current))
    this.dynamicAnchors.push(current);
  for (const key of guard_exports.Keys(current))
    __classPrivateFieldGet(this, _Stack_instances, "m", _Stack_PushResourceAnchors2).call(this, current[key], false);
}, _Stack_PopResourceAnchors = function _Stack_PopResourceAnchors2(schema, isRoot = true) {
  if (!IsSchemaObject(schema))
    return;
  const current = schema;
  if (!isRoot && IsId(current))
    return;
  if (!isRoot && IsDynamicAnchor(current))
    this.dynamicAnchors.pop();
  for (const key of guard_exports.Keys(current))
    __classPrivateFieldGet(this, _Stack_instances, "m", _Stack_PopResourceAnchors2).call(this, current[key], false);
}, _Stack_FromContext = function _Stack_FromContext2(ref) {
  return guard_exports.HasPropertyKey(this.context, ref.$ref) ? this.context[ref.$ref] : void 0;
}, _Stack_FromRef = function _Stack_FromRef2(ref) {
  const root = this.schema;
  return !ref.$ref.startsWith("#") ? resolve_exports.Ref(root, ref.$ref) : resolve_exports.Ref(this.Base(), ref.$ref);
};

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/errors.mjs
function Errors(...args) {
  const [context, schema, value] = arguments_exports.Match(args, {
    3: (context2, schema2, value2) => [context2, schema2, value2],
    2: (schema2, value2) => [{}, schema2, value2]
  });
  const settings2 = settings_exports.Get();
  const locale2 = Get2();
  const errors = [];
  const stack = new Stack(context, schema);
  const errorContext = new ErrorContext((error) => {
    if (guard_exports.IsGreaterEqualThan(errors.length, settings2.maxErrors))
      return;
    return errors.push({ ...error, message: locale2(error) });
  });
  const result = ErrorSchema(stack, errorContext, "#", "", schema, value);
  return [result, errors];
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/schema/check.mjs
function Check(...args) {
  const [context, schema, value] = arguments_exports.Match(args, {
    3: (context2, schema2, value2) => [context2, schema2, value2],
    2: (schema2, value2) => [{}, schema2, value2]
  });
  const stack = new Stack(context, schema);
  const checkContext = new CheckContext();
  return CheckSchema(stack, checkContext, schema, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/check/check.mjs
function Check2(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  return Check(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/errors/errors.mjs
function Errors2(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  const [_, errors] = Errors(context, type, value);
  return errors;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/assert/assert.mjs
var AssertError = class extends Error {
  constructor(source, value, errors) {
    super(source);
    Object.defineProperty(this, "cause", {
      value: { source, errors, value },
      writable: false,
      configurable: false,
      enumerable: false
    });
  }
};
function Assert(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  const check2 = Check2(context, type, value);
  if (!check2)
    throw new AssertError("Assert", value, Errors2(context, type, value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_array.mjs
function FromArray7(context, type, value) {
  if (!guard_exports.IsArray(value))
    return value;
  return value.map((value2) => FromType19(context, type.items, value2));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_base.mjs
function FromBase(_context, type, value) {
  return type.Clean(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_cyclic.mjs
function FromCyclic6(context, type, value) {
  return FromType19({ ...context, ...type.$defs }, Ref(type.$ref), value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_intersect.mjs
function EvaluateIntersection(context, type) {
  const additionalProperties = guard_exports.HasPropertyKey(type, "unevaluatedProperties") ? { additionalProperties: type.unevaluatedProperties } : {};
  const instantiated = Instantiate(context, type);
  const evaluated = Evaluate(instantiated);
  return IsObject2(evaluated) ? Options2(evaluated, additionalProperties) : evaluated;
}
function FromIntersect6(context, type, value) {
  const evaluated = EvaluateIntersection(context, type);
  return FromType19(context, evaluated, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/additional.mjs
function GetAdditionalProperties(type) {
  const additionalProperties = guard_exports.HasPropertyKey(type, "additionalProperties") ? type.additionalProperties : void 0;
  return additionalProperties;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_object.mjs
function FromObject10(context, type, value) {
  if (!guard_exports.IsObject(value) || guard_exports.IsArray(value))
    return value;
  const additionalProperties = GetAdditionalProperties(type);
  for (const key of guard_exports.Keys(value)) {
    if (guard_exports.HasPropertyKey(type.properties, key)) {
      value[key] = FromType19(context, type.properties[key], value[key]);
      continue;
    }
    const unknownCheck = (
      // 1. additionalProperties: true
      guard_exports.IsBoolean(additionalProperties) && guard_exports.IsEqual(additionalProperties, true) || IsSchema(additionalProperties) && Check2(context, additionalProperties, value[key])
    );
    if (unknownCheck) {
      value[key] = FromType19(context, additionalProperties, value[key]);
      continue;
    }
    delete value[key];
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_record.mjs
function FromRecord2(context, type, value) {
  if (!guard_exports.IsObject(value))
    return value;
  const additionalProperties = GetAdditionalProperties(type);
  const [recordPattern, recordValue] = [new RegExp(RecordPattern(type)), RecordValue(type)];
  for (const key of guard_exports.Keys(value)) {
    if (recordPattern.test(key)) {
      value[key] = FromType19(context, recordValue, value[key]);
      continue;
    }
    const unknownCheck = (
      // 1. additionalProperties: true
      guard_exports.IsBoolean(additionalProperties) && guard_exports.IsEqual(additionalProperties, true) || IsSchema(additionalProperties) && Check2(context, additionalProperties, value[key])
    );
    if (unknownCheck) {
      value[key] = FromType19(context, additionalProperties, value[key]);
      continue;
    }
    delete value[key];
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_ref.mjs
function FromRef5(context, type, value) {
  return guard_exports.HasPropertyKey(context, type.$ref) ? FromType19(context, context[type.$ref], value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_tuple.mjs
function FromTuple5(context, schema, value) {
  if (!guard_exports.IsArray(value))
    return value;
  const length = Math.min(value.length, schema.items.length);
  for (let index = 0; index < length; index++) {
    value[index] = FromType19(context, schema.items[index], value[index]);
  }
  return guard_exports.IsGreaterThan(value.length, length) ? value.slice(0, length) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clone/clone.mjs
function FromClassInstance(value) {
  return value;
}
function FromObjectInstance(value) {
  const result = {};
  for (const key of guard_exports.Keys(value)) {
    if (guard_exports.IsUnsafePropertyKey(key))
      continue;
    result[key] = Clone2(value[key]);
  }
  for (const key of guard_exports.Symbols(value)) {
    result[key] = Clone2(value[key]);
  }
  return result;
}
function FromObject11(value) {
  return guard_exports.IsClassInstance(value) ? FromClassInstance(value) : FromObjectInstance(value);
}
function FromArray8(value) {
  return value.map((element) => Clone2(element));
}
function FromTypedArray(value) {
  return value.slice();
}
function FromMap(value) {
  return new Map(Clone2([...value.entries()]));
}
function FromSet(value) {
  return new Set(Clone2([...value.values()]));
}
function FromValue4(value) {
  return value;
}
function Clone2(value) {
  return globals_exports.IsTypeArray(value) ? FromTypedArray(value) : globals_exports.IsMap(value) ? FromMap(value) : globals_exports.IsSet(value) ? FromSet(value) : guard_exports.IsArray(value) ? FromArray8(value) : guard_exports.IsObject(value) ? FromObject11(value) : FromValue4(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/shared/union_priority_sort.mjs
function DeterministicCompare(left, right) {
  return JSON.stringify(left).localeCompare(JSON.stringify(right));
}
function UnionPrioritySort(types, order = 1) {
  return types.sort((left, right) => {
    const result = Compare(left, right);
    return (guard_exports.IsEqual(result, "disjoint") ? DeterministicCompare(left, right) : guard_exports.IsEqual(result, "right-inside") ? 1 : guard_exports.IsEqual(result, "left-inside") ? -1 : DeterministicCompare(left, right)) * order;
  });
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_union.mjs
function FromUnion9(context, type, value) {
  for (const schema of UnionPrioritySort(type.anyOf)) {
    const clean = FromType19(context, schema, Clone2(value));
    if (Check2(context, schema, clean))
      return clean;
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/from_type.mjs
function FromType19(context, type, value) {
  return IsArray2(type) ? FromArray7(context, type, value) : IsBase(type) ? FromBase(context, type, value) : IsCyclic(type) ? FromCyclic6(context, type, value) : IsIntersect(type) ? FromIntersect6(context, type, value) : IsObject2(type) ? FromObject10(context, type, value) : IsRecord(type) ? FromRecord2(context, type, value) : IsRef(type) ? FromRef5(context, type, value) : IsTuple(type) ? FromTuple5(context, type, value) : IsUnion(type) ? FromUnion9(context, type, value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/clean/clean.mjs
function Clean(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  return FromType19(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try.mjs
var try_exports = {};
__export(try_exports, {
  Fail: () => Fail,
  IsOk: () => IsOk,
  Ok: () => Ok,
  TryArray: () => TryArray,
  TryBigInt: () => TryBigInt,
  TryBoolean: () => TryBoolean,
  TryNull: () => TryNull,
  TryNumber: () => TryNumber,
  TryString: () => TryString,
  TryUndefined: () => TryUndefined
});

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_result.mjs
function IsOk(value) {
  return guard_exports.IsObject(value) && guard_exports.HasPropertyKey(value, "value");
}
function Ok(value) {
  return { value };
}
function Fail() {
  return void 0;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_array.mjs
function TryArray(value) {
  return guard_exports.IsArray(value) ? Ok(value) : Ok([value]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_bigint.mjs
function FromBoolean2(value) {
  return guard_exports.IsEqual(value, true) ? Ok(BigInt(1)) : Ok(BigInt(0));
}
var bigintPattern = /^-?(0|[1-9]\d*)n$/;
var decimalPattern = /^-?(0|[1-9]\d*)\.\d+$/;
var integerPattern = /^-?(0|[1-9]\d*)$/;
function IsStringBigIntLike(value) {
  return bigintPattern.test(value);
}
function IsStringDecimalLike(value) {
  return decimalPattern.test(value);
}
function IsStringIntegerLike(value) {
  return integerPattern.test(value);
}
function FromString2(value) {
  const lowercase = value.toLowerCase();
  return IsStringBigIntLike(value) ? Ok(BigInt(value.slice(0, value.length - 1))) : IsStringDecimalLike(value) ? Ok(BigInt(value.split(".")[0])) : IsStringIntegerLike(value) ? Ok(BigInt(value)) : guard_exports.IsEqual(lowercase, "false") ? Ok(BigInt(0)) : guard_exports.IsEqual(lowercase, "true") ? Ok(BigInt(1)) : Fail();
}
function TryBigInt(value) {
  return guard_exports.IsBigInt(value) ? Ok(value) : guard_exports.IsBoolean(value) ? FromBoolean2(value) : guard_exports.IsNumber(value) ? Ok(BigInt(Math.trunc(value))) : guard_exports.IsNull(value) ? Ok(BigInt(0)) : guard_exports.IsString(value) ? FromString2(value) : guard_exports.IsUndefined(value) ? Ok(BigInt(0)) : Fail();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_boolean.mjs
function FromBigInt2(value) {
  return guard_exports.IsEqual(value, BigInt(0)) ? Ok(false) : guard_exports.IsEqual(value, BigInt(1)) ? Ok(true) : Fail();
}
function FromNumber2(value) {
  return guard_exports.IsEqual(value, 0) ? Ok(false) : guard_exports.IsEqual(value, 1) ? Ok(true) : Fail();
}
function FromString3(value) {
  return guard_exports.IsEqual(value.toLowerCase(), "false") ? Ok(false) : guard_exports.IsEqual(value.toLowerCase(), "true") ? Ok(true) : guard_exports.IsEqual(value, "0") ? Ok(false) : guard_exports.IsEqual(value, "1") ? Ok(true) : Fail();
}
function TryBoolean(value) {
  return guard_exports.IsBigInt(value) ? FromBigInt2(value) : guard_exports.IsBoolean(value) ? Ok(value) : guard_exports.IsNumber(value) ? FromNumber2(value) : guard_exports.IsNull(value) ? Ok(false) : guard_exports.IsString(value) ? FromString3(value) : guard_exports.IsUndefined(value) ? Ok(false) : Fail();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_null.mjs
function FromBigInt3(value) {
  return guard_exports.IsEqual(value, BigInt(0)) ? Ok(null) : Fail();
}
function FromBoolean3(value) {
  return guard_exports.IsEqual(value, false) ? Ok(null) : Fail();
}
function FromNumber3(value) {
  return guard_exports.IsEqual(value, 0) ? Ok(null) : Fail();
}
function FromString4(value) {
  const lowercase = value.toLowerCase();
  const predicate = guard_exports.IsEqual(lowercase, "undefined") || guard_exports.IsEqual(lowercase, "null") || guard_exports.IsEqual(value, "") || guard_exports.IsEqual(value, "0");
  return predicate ? Ok(null) : Fail();
}
function TryNull(value) {
  return guard_exports.IsBigInt(value) ? FromBigInt3(value) : guard_exports.IsBoolean(value) ? FromBoolean3(value) : guard_exports.IsNumber(value) ? FromNumber3(value) : guard_exports.IsNull(value) ? Ok(null) : guard_exports.IsString(value) ? FromString4(value) : guard_exports.IsUndefined(value) ? Ok(null) : Fail();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_number.mjs
var maxBigInt = BigInt(Number.MAX_SAFE_INTEGER);
var minBigInt = BigInt(Number.MIN_SAFE_INTEGER);
function FromBigInt4(value) {
  return value <= maxBigInt && value >= minBigInt ? Ok(Number(value)) : Fail();
}
function FromBoolean4(value) {
  return Ok(value ? 1 : 0);
}
function FromString5(value) {
  const coerced = +value;
  if (guard_exports.IsNumber(coerced))
    return Ok(coerced);
  const lowercase = value.toLowerCase();
  if (guard_exports.IsEqual(lowercase, "false"))
    return Ok(0);
  if (guard_exports.IsEqual(lowercase, "true"))
    return Ok(1);
  const result = TryBigInt(value);
  if (IsOk(result))
    return result.value <= maxBigInt && result.value >= minBigInt ? Ok(Number(result.value)) : Fail();
  return Fail();
}
function TryNumber(value) {
  return guard_exports.IsBigInt(value) ? FromBigInt4(value) : guard_exports.IsBoolean(value) ? FromBoolean4(value) : guard_exports.IsNumber(value) ? Ok(value) : guard_exports.IsNull(value) ? Ok(0) : guard_exports.IsString(value) ? FromString5(value) : guard_exports.IsUndefined(value) ? Ok(0) : Fail();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_string.mjs
function TryString(value) {
  return guard_exports.IsBigInt(value) ? Ok(value.toString()) : guard_exports.IsBoolean(value) ? Ok(value.toString()) : guard_exports.IsNumber(value) ? Ok(value.toString()) : guard_exports.IsNull(value) ? Ok("null") : guard_exports.IsString(value) ? Ok(value) : guard_exports.IsUndefined(value) ? Ok("") : Fail();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/try/try_undefined.mjs
function FromBigInt5(value) {
  return guard_exports.IsEqual(value, BigInt(0)) ? Ok(void 0) : Fail();
}
function FromBoolean5(value) {
  return guard_exports.IsEqual(value, false) ? Ok(void 0) : Fail();
}
function FromNumber4(value) {
  return guard_exports.IsEqual(value, 0) ? Ok(void 0) : Fail();
}
function FromString6(value) {
  const lowercase = value.toLowerCase();
  const predicate = guard_exports.IsEqual(lowercase, "undefined") || guard_exports.IsEqual(lowercase, "null") || guard_exports.IsEqual(value, "") || guard_exports.IsEqual(value, "0");
  return predicate ? Ok(void 0) : Fail();
}
function TryUndefined(value) {
  return guard_exports.IsBigInt(value) ? FromBigInt5(value) : guard_exports.IsBoolean(value) ? FromBoolean5(value) : guard_exports.IsNumber(value) ? FromNumber4(value) : guard_exports.IsNull(value) ? Ok(void 0) : guard_exports.IsString(value) ? FromString6(value) : guard_exports.IsUndefined(value) ? Ok(value) : Fail();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_array.mjs
function FromArray9(context, type, value) {
  const result = try_exports.TryArray(value);
  return result.value.map((value2) => FromType20(context, type.items, value2));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_base.mjs
function FromBase2(_context, type, value) {
  return type.Convert(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_bigint.mjs
function FromBigInt6(_context, _type, value) {
  const result = try_exports.TryBigInt(value);
  return try_exports.IsOk(result) ? result.value : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_boolean.mjs
function FromBoolean6(_context, _type, value) {
  const result = try_exports.TryBoolean(value);
  return try_exports.IsOk(result) ? result.value : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_cyclic.mjs
function FromCyclic7(context, type, value) {
  return FromType20({ ...context, ...type.$defs }, Ref(type.$ref), value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_union.mjs
function FromUnion10(context, type, value) {
  const matched = type.anyOf.some((type2) => Check2(context, type2, value));
  if (matched)
    return value;
  const candidates = type.anyOf.map((type2) => FromType20(context, type2, Clone2(value)));
  const selected = candidates.find((value2) => Check2(context, type, value2));
  return guard_exports.IsUndefined(selected) ? value : selected;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_enum.mjs
function FromEnum2(context, type, value) {
  const union = EnumToUnion(type);
  return FromUnion10(context, union, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_integer.mjs
function FromInteger(_context, _type, value) {
  const result = try_exports.TryNumber(value);
  return try_exports.IsOk(result) ? Math.trunc(result.value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_intersect.mjs
function FromIntersect7(context, type, value) {
  const instantiated = Instantiate(context, type);
  const evaluated = Evaluate(instantiated);
  return FromType20(context, evaluated, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_literal.mjs
function FromLiteralBigInt(_context, type, value) {
  const result = try_exports.TryBigInt(value);
  return try_exports.IsOk(result) && guard_exports.IsEqual(type.const, result.value) ? result.value : value;
}
function FromLiteralBoolean(_context, type, value) {
  const result = try_exports.TryBoolean(value);
  return try_exports.IsOk(result) && guard_exports.IsEqual(type.const, result.value) ? result.value : value;
}
function FromLiteralNumber(_context, type, value) {
  const result = try_exports.TryNumber(value);
  return try_exports.IsOk(result) && guard_exports.IsEqual(type.const, result.value) ? result.value : value;
}
function FromLiteralString(_context, type, value) {
  const result = try_exports.TryString(value);
  return try_exports.IsOk(result) && guard_exports.IsEqual(type.const, result.value) ? result.value : value;
}
function FromLiteral6(context, type, value) {
  if (guard_exports.IsEqual(type.const, value))
    return value;
  return IsLiteralBigInt(type) ? FromLiteralBigInt(context, type, value) : IsLiteralBoolean(type) ? FromLiteralBoolean(context, type, value) : IsLiteralNumber(type) ? FromLiteralNumber(context, type, value) : IsLiteralString(type) ? FromLiteralString(context, type, value) : Unreachable();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_null.mjs
function FromNull2(_context, _type, value) {
  const result = try_exports.TryNull(value);
  return try_exports.IsOk(result) ? result.value : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_number.mjs
function FromNumber5(_context, _type, value) {
  const result = try_exports.TryNumber(value);
  return try_exports.IsOk(result) ? result.value : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_additional.mjs
function FromAdditionalProperties(context, entries, additionalProperties, value) {
  const keys = guard_exports.Keys(value);
  for (const [regexp, _] of entries) {
    for (const key of keys) {
      if (!regexp.test(key)) {
        value[key] = FromType20(context, additionalProperties, value[key]);
      }
    }
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/shared/optional_undefined.mjs
function IsOptionalUndefined(property, key, value) {
  return IsOptional(property) && guard_exports.IsUndefined(value[key]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_object.mjs
function FromProperties4(context, type, value) {
  const entries = guard_exports.EntriesRegExp(type.properties);
  const keys = guard_exports.Keys(value);
  for (const [regexp, property] of entries) {
    for (const key of keys) {
      if (!regexp.test(key) || IsOptionalUndefined(property, key, value))
        continue;
      value[key] = FromType20(context, property, value[key]);
    }
  }
  return guard_exports.HasPropertyKey(type, "additionalProperties") && guard_exports.IsObject(type.additionalProperties) ? FromAdditionalProperties(context, entries, type.additionalProperties, value) : value;
}
function FromObject12(context, type, value) {
  return guard_exports.IsObjectNotArray(value) ? FromProperties4(context, type, value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_record.mjs
function FromPatternProperties(context, type, value) {
  const entries = guard_exports.EntriesRegExp(type.patternProperties);
  const keys = guard_exports.Keys(value);
  for (const [regexp, schema] of entries) {
    for (const key of keys) {
      if (regexp.test(key)) {
        value[key] = FromType20(context, schema, value[key]);
      }
    }
  }
  return guard_exports.HasPropertyKey(type, "additionalProperties") && guard_exports.IsObject(type.additionalProperties) ? FromAdditionalProperties(context, entries, type.additionalProperties, value) : value;
}
function FromRecord3(context, type, value) {
  return guard_exports.IsObjectNotArray(value) ? FromPatternProperties(context, type, value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_ref.mjs
function FromRef6(context, type, value) {
  return guard_exports.HasPropertyKey(context, type.$ref) ? FromType20(context, context[type.$ref], value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_string.mjs
function FromString7(_context, _type, value) {
  const result = try_exports.TryString(value);
  return try_exports.IsOk(result) ? result.value : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_template_literal.mjs
function FromTemplateLiteral4(context, type, value) {
  const decoded = TemplateLiteralDecode(type.pattern);
  return FromType20(context, decoded, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_tuple.mjs
function FromTuple6(context, type, value) {
  if (!guard_exports.IsArray(value))
    return value;
  for (let index = 0; index < Math.min(type.items.length, value.length); index++) {
    value[index] = FromType20(context, type.items[index], value[index]);
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_undefined.mjs
function FromUndefined2(_context, _type, value) {
  const result = try_exports.TryUndefined(value);
  return try_exports.IsOk(result) ? result.value : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_void.mjs
function FromVoid(_context, _type, value) {
  const result = try_exports.TryUndefined(value);
  return try_exports.IsOk(result) ? void 0 : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/from_type.mjs
function FromType20(context, type, value) {
  return IsArray2(type) ? FromArray9(context, type, value) : IsBase(type) ? FromBase2(context, type, value) : IsBigInt2(type) ? FromBigInt6(context, type, value) : IsBoolean3(type) ? FromBoolean6(context, type, value) : IsCyclic(type) ? FromCyclic7(context, type, value) : IsEnum(type) ? FromEnum2(context, type, value) : IsInteger2(type) ? FromInteger(context, type, value) : IsIntersect(type) ? FromIntersect7(context, type, value) : IsLiteral(type) ? FromLiteral6(context, type, value) : IsNull2(type) ? FromNull2(context, type, value) : IsNumber3(type) ? FromNumber5(context, type, value) : IsObject2(type) ? FromObject12(context, type, value) : IsRecord(type) ? FromRecord3(context, type, value) : IsRef(type) ? FromRef6(context, type, value) : IsString3(type) ? FromString7(context, type, value) : IsTemplateLiteral(type) ? FromTemplateLiteral4(context, type, value) : IsTuple(type) ? FromTuple6(context, type, value) : IsUndefined2(type) ? FromUndefined2(context, type, value) : IsUnion(type) ? FromUnion10(context, type, value) : IsVoid(type) ? FromVoid(context, type, value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/convert/convert.mjs
function Convert(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  return FromType20(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_array.mjs
function FromArray10(context, type, value) {
  if (!guard_exports.IsArray(value))
    return value;
  for (let i = 0; i < value.length; i++) {
    value[i] = FromType21(context, type.items, value[i]);
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_base.mjs
function FromBase3(context, type, value) {
  return type.Default(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_cyclic.mjs
function FromCyclic8(context, type, value) {
  return FromType21({ ...context, ...type.$defs }, Ref(type.$ref), value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_default.mjs
function FromDefault(type, value) {
  if (!guard_exports.IsUndefined(value))
    return value;
  return guard_exports.IsFunction(type.default) ? type.default() : Clone2(type.default);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_intersect.mjs
function FromIntersect8(context, type, value) {
  const instantiated = Instantiate(context, type);
  const evaluated = Evaluate(instantiated);
  return FromType21(context, evaluated, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_object.mjs
function FromObject13(context, type, value) {
  if (!guard_exports.IsObject(value))
    return value;
  const knownPropertyKeys = guard_exports.Keys(type.properties);
  for (const key of knownPropertyKeys) {
    const propertyValue = FromType21(context, type.properties[key], value[key]);
    const isUnassignableUndefined = guard_exports.IsUndefined(propertyValue) && (IsOptional(type.properties[key]) || !guard_exports.HasPropertyKey(type.properties[key], "default"));
    if (isUnassignableUndefined)
      continue;
    value[key] = FromType21(context, type.properties[key], value[key]);
  }
  if (!IsAdditionalProperties(type) || guard_exports.IsBoolean(type.additionalProperties))
    return value;
  for (const key of guard_exports.Keys(value)) {
    if (knownPropertyKeys.includes(key))
      continue;
    value[key] = FromType21(context, type.additionalProperties, value[key]);
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_record.mjs
function FromRecord4(context, type, value) {
  if (!guard_exports.IsObject(value))
    return value;
  const [recordKey, recordValue] = [new RegExp(RecordPattern(type)), RecordValue(type)];
  for (const key of guard_exports.Keys(value)) {
    if (!(recordKey.test(key) && IsDefault(recordValue)))
      continue;
    value[key] = FromType21(context, recordValue, value[key]);
  }
  if (!IsAdditionalProperties(type))
    return value;
  for (const key of guard_exports.Keys(value)) {
    if (recordKey.test(key))
      continue;
    value[key] = FromType21(context, type.additionalProperties, value[key]);
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_ref.mjs
function FromRef7(context, type, value) {
  return guard_exports.HasPropertyKey(context, type.$ref) ? FromType21(context, context[type.$ref], value) : value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_tuple.mjs
function FromTuple7(context, schema, value) {
  if (!guard_exports.IsArray(value))
    return value;
  const [items, max] = [schema.items, Math.max(schema.items.length, value.length)];
  for (let i = 0; i < max; i++) {
    if (i < items.length)
      value[i] = FromType21(context, items[i], value[i]);
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_union.mjs
function FromUnion11(context, schema, value) {
  for (const inner of schema.anyOf) {
    const result = FromType21(context, inner, Clone2(value));
    if (Check2(context, inner, result)) {
      return result;
    }
  }
  return value;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/from_type.mjs
function FromType21(context, type, value) {
  const defaulted = IsDefault(type) ? FromDefault(type, value) : value;
  return IsArray2(type) ? FromArray10(context, type, defaulted) : IsBase(type) ? FromBase3(context, type, defaulted) : IsCyclic(type) ? FromCyclic8(context, type, defaulted) : IsIntersect(type) ? FromIntersect8(context, type, defaulted) : IsObject2(type) ? FromObject13(context, type, defaulted) : IsRecord(type) ? FromRecord4(context, type, defaulted) : IsRef(type) ? FromRef7(context, type, defaulted) : IsTuple(type) ? FromTuple7(context, type, defaulted) : IsUnion(type) ? FromUnion11(context, type, defaulted) : defaulted;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/default/default.mjs
function Default(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  return FromType21(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/pipeline/pipeline.mjs
function Pipeline(pipeline) {
  return (...args) => {
    const [context, type, value] = arguments_exports.Match(args, {
      3: (context2, type2, value2) => [context2, type2, value2],
      2: (type2, value2) => [{}, type2, value2]
    });
    return pipeline.reduce((result, func) => func(context, type, result), value);
  };
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/callback.mjs
function Decode3(_context, type, value) {
  return type["~codec"].decode(value);
}
function Encode2(_context, type, value) {
  return type["~codec"].encode(value);
}
function Callback(direction, context, type, value) {
  if (!IsCodec(type))
    return value;
  return guard_exports.IsEqual(direction, "Decode") ? Decode3(context, type, value) : Encode2(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_array.mjs
function Decode4(direction, context, type, value) {
  if (!guard_exports.IsArray(value))
    return Unreachable();
  for (let i = 0; i < value.length; i++) {
    value[i] = FromType22(direction, context, type.items, value[i]);
  }
  return Callback(direction, context, type, value);
}
function Encode3(direction, context, type, value) {
  const exterior = Callback(direction, context, type, value);
  if (!guard_exports.IsArray(exterior))
    return exterior;
  for (let i = 0; i < exterior.length; i++) {
    exterior[i] = FromType22(direction, context, type.items, exterior[i]);
  }
  return exterior;
}
function FromArray11(direction, context, type, value) {
  return guard_exports.IsEqual(direction, "Decode") ? Decode4(direction, context, type, value) : Encode3(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_cyclic.mjs
function FromCyclic9(direction, context, type, value) {
  value = FromType22(direction, { ...context, ...type.$defs }, Ref(type.$ref), value);
  return Callback(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_intersect.mjs
function MergeInteriors(interiors) {
  return interiors.reduce((results, interior) => ({ ...results, ...interior }), {});
}
function NonMatchingInterior(value, interiors) {
  for (const interior of interiors)
    if (!guard_exports.IsDeepEqual(value, interior))
      return interior;
  return value;
}
function Decode5(direction, context, type, value) {
  if (guard_exports.IsEqual(type.allOf.length, 0))
    return Callback(direction, context, type, value);
  const interiors = type.allOf.map((schema) => FromType22(direction, context, schema, Clean(schema, Clone2(value))));
  const structural = interiors.every((result) => guard_exports.IsObject(result));
  const exterior = structural ? MergeInteriors(interiors) : NonMatchingInterior(value, interiors);
  return Callback(direction, context, type, exterior);
}
function Encode4(direction, context, type, value) {
  if (guard_exports.IsEqual(type.allOf.length, 0))
    return Callback(direction, context, type, value);
  const exterior = Callback(direction, context, type, value);
  const interiors = type.allOf.map((schema) => FromType22(direction, context, schema, Clean(schema, Clone2(exterior))));
  const structural = interiors.every((result) => guard_exports.IsObject(result));
  if (structural)
    return MergeInteriors(interiors);
  return NonMatchingInterior(exterior, interiors);
}
function FromIntersect9(direction, context, type, value) {
  return guard_exports.IsEqual(direction, "Decode") ? Decode5(direction, context, type, value) : Encode4(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_object.mjs
function Decode6(direction, context, type, value) {
  if (!guard_exports.IsObjectNotArray(value))
    return Unreachable();
  for (const key of guard_exports.Keys(type.properties)) {
    if (!guard_exports.HasPropertyKey(value, key) || IsOptionalUndefined(type.properties[key], key, value))
      continue;
    value[key] = FromType22(direction, context, type.properties[key], value[key]);
  }
  return Callback(direction, context, type, value);
}
function Encode5(direction, context, type, value) {
  const exterior = Callback(direction, context, type, value);
  if (!guard_exports.IsObjectNotArray(exterior))
    return exterior;
  for (const key of guard_exports.Keys(type.properties)) {
    if (!guard_exports.HasPropertyKey(exterior, key) || IsOptionalUndefined(type.properties[key], key, exterior))
      continue;
    exterior[key] = FromType22(direction, context, type.properties[key], exterior[key]);
  }
  return exterior;
}
function FromObject14(direction, context, type, value) {
  return guard_exports.IsEqual(direction, "Decode") ? Decode6(direction, context, type, value) : Encode5(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_record.mjs
function Decode7(direction, context, type, value) {
  if (!guard_exports.IsObjectNotArray(value))
    return Unreachable();
  const regexp = new RegExp(RecordPattern(type));
  for (const key of guard_exports.Keys(value)) {
    if (!regexp.test(key))
      Unreachable();
    value[key] = FromType22(direction, context, RecordValue(type), value[key]);
  }
  return Callback(direction, context, type, value);
}
function Encode6(direction, context, type, value) {
  const exterior = Callback(direction, context, type, value);
  if (!guard_exports.IsObjectNotArray(exterior))
    return exterior;
  const regexp = new RegExp(RecordPattern(type));
  for (const key of guard_exports.Keys(exterior)) {
    if (!regexp.test(key))
      continue;
    exterior[key] = FromType22(direction, context, RecordValue(type), exterior[key]);
  }
  return exterior;
}
function FromRecord5(direction, context, type, value) {
  return guard_exports.IsEqual(direction, "Decode") ? Decode7(direction, context, type, value) : Encode6(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_ref.mjs
function ResolveRef(direction, context, type, value) {
  return guard_exports.HasPropertyKey(context, type.$ref) ? FromType22(direction, context, context[type.$ref], value) : value;
}
function FromRef8(direction, context, type, value) {
  return guard_exports.IsEqual(direction, "Decode") ? Callback(direction, context, type, ResolveRef(direction, context, type, value)) : ResolveRef(direction, context, type, Callback(direction, context, type, value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_tuple.mjs
function Decode8(direction, context, type, value) {
  if (!guard_exports.IsArray(value))
    return Unreachable();
  for (let i = 0; i < Math.min(type.items.length, value.length); i++) {
    value[i] = FromType22(direction, context, type.items[i], value[i]);
  }
  return Callback(direction, context, type, value);
}
function Encode7(direction, context, type, value) {
  const exterior = Callback(direction, context, type, value);
  if (!guard_exports.IsArray(exterior))
    return value;
  for (let i = 0; i < Math.min(type.items.length, exterior.length); i++) {
    exterior[i] = FromType22(direction, context, type.items[i], exterior[i]);
  }
  return exterior;
}
function FromTuple8(direction, context, type, value) {
  return guard_exports.IsEqual(direction, "Decode") ? Decode8(direction, context, type, value) : Encode7(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_union.mjs
function Decode9(direction, context, type, value) {
  for (const schema of UnionPrioritySort(type.anyOf, 1)) {
    if (!Check2(context, schema, value))
      continue;
    const variant = FromType22(direction, context, schema, value);
    return Callback(direction, context, type, variant);
  }
  return value;
}
function Encode8(direction, context, type, value) {
  const exterior = Callback(direction, context, type, value);
  for (const schema of UnionPrioritySort(type.anyOf, -1)) {
    const variant = FromType22(direction, context, schema, Clone2(exterior));
    if (!Check2(context, schema, variant))
      continue;
    return variant;
  }
  return exterior;
}
function FromUnion12(direction, context, type, value) {
  return guard_exports.IsEqual(direction, "Decode") ? Decode9(direction, context, type, value) : Encode8(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/from_type.mjs
function FromType22(direction, context, type, value) {
  return IsArray2(type) ? FromArray11(direction, context, type, value) : IsCyclic(type) ? FromCyclic9(direction, context, type, value) : IsIntersect(type) ? FromIntersect9(direction, context, type, value) : IsObject2(type) ? FromObject14(direction, context, type, value) : IsRecord(type) ? FromRecord5(direction, context, type, value) : IsRef(type) ? FromRef8(direction, context, type, value) : IsTuple(type) ? FromTuple8(direction, context, type, value) : IsUnion(type) ? FromUnion12(direction, context, type, value) : Callback(direction, context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/decode.mjs
var DecodeError = class extends AssertError {
  constructor(value, errors) {
    super("Decode", value, errors);
  }
};
function Assert2(context, type, value) {
  if (!Check2(context, type, value))
    throw new DecodeError(value, Errors2(context, type, value));
  return value;
}
function DecodeUnsafe(context, type, value) {
  return FromType22("Decode", context, type, value);
}
var Decoder = Pipeline([
  (_context, _type, value) => Clone2(value),
  (context, type, value) => Default(context, type, value),
  (context, type, value) => Convert(context, type, value),
  (context, type, value) => Clean(context, type, value),
  (context, type, value) => Assert2(context, type, value),
  (context, type, value) => DecodeUnsafe(context, type, value)
]);
function Decode10(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  return Decoder(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/encode.mjs
var EncodeError = class extends AssertError {
  constructor(value, errors) {
    super("Encode", value, errors);
  }
};
function Assert3(context, type, value) {
  if (!Check2(context, type, value))
    throw new EncodeError(value, Errors2(context, type, value));
  return value;
}
function EncodeUnsafe(context, type, value) {
  return FromType22("Encode", context, type, value);
}
var Encoder = Pipeline([
  (_context, _type, value) => Clone2(value),
  (context, type, value) => EncodeUnsafe(context, type, value),
  (context, type, value) => Default(context, type, value),
  (context, type, value) => Convert(context, type, value),
  (context, type, value) => Clean(context, type, value),
  (context, type, value) => Assert3(context, type, value)
]);
function Encode9(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  return Encoder(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/codec/has.mjs
function FromArray12(context, type) {
  return IsCodec(type) || FromType23(context, type.items);
}
function FromCyclic10(context, type) {
  return IsCodec(type) || FromRef9({ ...context, ...type.$defs }, Ref(type.$ref));
}
function FromIntersect10(context, type) {
  return IsCodec(type) || type.allOf.some((type2) => FromType23(context, type2));
}
function FromObject15(context, type) {
  return IsCodec(type) || guard_exports.Keys(type.properties).some((key) => {
    return FromType23(context, type.properties[key]);
  });
}
function FromRecord6(context, type) {
  return IsCodec(type) || FromType23(context, RecordValue(type));
}
function FromRef9(context, type) {
  if (visited.has(type.$ref))
    return false;
  visited.add(type.$ref);
  return IsCodec(type) || guard_exports.HasPropertyKey(context, type.$ref) && FromType23(context, context[type.$ref]);
}
function FromTuple9(context, type) {
  return IsCodec(type) || type.items.some((type2) => FromType23(context, type2));
}
function FromUnion13(context, type) {
  return IsCodec(type) || type.anyOf.some((type2) => FromType23(context, type2));
}
function FromType23(context, type) {
  return IsArray2(type) ? FromArray12(context, type) : IsCyclic(type) ? FromCyclic10(context, type) : IsIntersect(type) ? FromIntersect10(context, type) : IsObject2(type) ? FromObject15(context, type) : IsRecord(type) ? FromRecord6(context, type) : IsRef(type) ? FromRef9(context, type) : IsTuple(type) ? FromTuple9(context, type) : IsUnion(type) ? FromUnion13(context, type) : IsCodec(type);
}
var visited = /* @__PURE__ */ new Set();
function HasCodec(...args) {
  const [context, type] = arguments_exports.Match(args, {
    2: (context2, type2) => [context2, type2],
    1: (type2) => [{}, type2]
  });
  visited.clear();
  return FromType23(context, type);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/error.mjs
var CreateError = class extends Error {
  constructor(type, message) {
    super(message);
    this.type = type;
  }
};

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_default.mjs
function FromDefault2(_context, schema) {
  return guard_exports.IsFunction(schema.default) ? schema.default(schema) : guard_exports.IsObject(schema.default) ? Clone2(schema.default) : schema.default;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_array.mjs
function FromArray13(context, type) {
  if (IsUniqueItems(type) && !IsDefault(type))
    throw new CreateError(type, "Arrays with uniqueItems constraints must specify a default annotation");
  const length = IsMinItems(type) ? type.minItems : 0;
  return Array.from({ length }, () => FromType24(context, type.items));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_async_iterator.mjs
async function* CreateAsyncIterator() {
}
function FromAsyncIterator(_context, _type) {
  return CreateAsyncIterator();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_base.mjs
function FromBase4(_context, type) {
  return type.Create();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_bigint.mjs
function FromBigInt7(_context, type) {
  return IsExclusiveMinimum(type) ? BigInt(type.exclusiveMinimum) + BigInt(1) : IsMinimum(type) ? BigInt(type.minimum) : BigInt(0);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_boolean.mjs
function FromBoolean7(_context, _type) {
  return false;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_constructor.mjs
function FromConstructor2(context, type) {
  const instanceType = FromType24(context, type.instanceType);
  return class {
    constructor() {
      Object.assign(this, instanceType);
    }
  };
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_cyclic.mjs
function FromCyclic11(context, type) {
  return FromType24({ ...context, ...type.$defs }, Ref(type.$ref));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_enum.mjs
function FromEnum3(context, type) {
  return FromType24(context, EnumToUnion(type));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_function.mjs
function FromFunction2(context, type) {
  const returnType = FromType24(context, type.returnType);
  return () => returnType;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_integer.mjs
function FromInteger2(_context, type) {
  return IsExclusiveMinimum(type) && guard_exports.IsNumber(type.exclusiveMinimum) ? type.exclusiveMinimum + 1 : IsMinimum(type) ? type.minimum : 0;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_intersect.mjs
function FromIntersect11(context, type) {
  const instantiated = Instantiate(context, type);
  const evaluated = Evaluate(instantiated);
  return FromType24(context, evaluated);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_iterator.mjs
function* CreateIterator() {
}
function FromIterator(_context, _type) {
  return CreateIterator();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_literal.mjs
function FromLiteral7(_context, type) {
  return type.const;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_never.mjs
function FromNever(_context, type) {
  throw new CreateError(type, "Cannot create TNever types");
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_null.mjs
function FromNull3(_context, _type) {
  return null;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_number.mjs
function FromNumber6(_context, type) {
  return IsExclusiveMinimum(type) && guard_exports.IsNumber(type.exclusiveMinimum) ? type.exclusiveMinimum + 1 : IsMinimum(type) ? type.minimum : 0;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_object.mjs
function FromObject16(context, type) {
  const required = guard_exports.IsUndefined(type.required) ? [] : type.required;
  return required.reduce((result, key) => {
    return { ...result, [key]: FromType24(context, type.properties[key]) };
  }, {});
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_promise.mjs
function FromPromise(context, type) {
  return Promise.resolve(FromType24(context, type.item));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_record.mjs
function FromRecord7(_context, type) {
  if (IsMinProperties(type) && !IsDefault(type))
    throw new CreateError(type, "Record with the minProperties constraint must have a default annotation");
  return {};
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_ref.mjs
function FromRef10(context, type) {
  return guard_exports.HasPropertyKey(context, type.$ref) ? FromType24(context, context[type.$ref]) : (() => {
    throw new CreateError(type, "Unable to deref Ref");
  })();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_string.mjs
function FromString8(_context, type) {
  const needsDefault = (IsPattern(type) || IsFormat(type)) && !IsDefault(type);
  if (needsDefault)
    throw Error("Strings with format or pattern constraints must specify default");
  const minLength = IsMinLength3(type) ? type.minLength : 0;
  return "".padEnd(minLength);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_symbol.mjs
function FromSymbol2(_context, _type) {
  return Symbol();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_template_literal.mjs
function FromTemplateLiteral5(context, type) {
  const decoded = TemplateLiteralDecode(type.pattern);
  if (IsString3(decoded))
    throw new CreateError(type, "Unable to create TemplateLiteral due to infinite type expansion");
  return FromType24(context, decoded);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_tuple.mjs
function FromTuple10(context, type) {
  return Array.from({ length: type.minItems }, (_, i) => FromType24(context, type.items[i]));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_undefined.mjs
function FromUndefined3(_context, _type) {
  return void 0;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_union.mjs
function FromUnion14(context, type) {
  if (guard_exports.IsEqual(type.anyOf.length, 0)) {
    throw Error("Unable to create Union with no variants");
  }
  return FromType24(context, type.anyOf[0]);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_void.mjs
function FromVoid2(_context, _type) {
  return void 0;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/from_type.mjs
function FromType24(context, type) {
  return (
    // -----------------------------------------------------
    // Default
    // -----------------------------------------------------
    IsDefault(type) ? FromDefault2(context, type) : (
      // -----------------------------------------------------
      // Types
      // -----------------------------------------------------
      IsArray2(type) ? FromArray13(context, type) : IsAsyncIterator2(type) ? FromAsyncIterator(context, type) : IsBase(type) ? FromBase4(context, type) : IsBigInt2(type) ? FromBigInt7(context, type) : IsBoolean3(type) ? FromBoolean7(context, type) : IsConstructor2(type) ? FromConstructor2(context, type) : IsCyclic(type) ? FromCyclic11(context, type) : IsEnum(type) ? FromEnum3(context, type) : IsFunction2(type) ? FromFunction2(context, type) : IsInteger2(type) ? FromInteger2(context, type) : IsIntersect(type) ? FromIntersect11(context, type) : IsIterator2(type) ? FromIterator(context, type) : IsLiteral(type) ? FromLiteral7(context, type) : IsNever(type) ? FromNever(context, type) : IsNull2(type) ? FromNull3(context, type) : IsNumber3(type) ? FromNumber6(context, type) : IsObject2(type) ? FromObject16(context, type) : IsPromise(type) ? FromPromise(context, type) : IsRecord(type) ? FromRecord7(context, type) : IsRef(type) ? FromRef10(context, type) : IsString3(type) ? FromString8(context, type) : IsSymbol2(type) ? FromSymbol2(context, type) : IsTemplateLiteral(type) ? FromTemplateLiteral5(context, type) : IsTuple(type) ? FromTuple10(context, type) : IsUndefined2(type) ? FromUndefined3(context, type) : IsUnion(type) ? FromUnion14(context, type) : IsVoid(type) ? FromVoid2(context, type) : void 0
    )
  );
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/create/create.mjs
function Create2(...args) {
  const [context, type] = arguments_exports.Match(args, {
    2: (context2, type2) => [context2, type2],
    1: (type2) => [{}, type2]
  });
  return FromType24(context, type);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/equal/equal.mjs
function Equal(left, right) {
  return guard_exports.IsDeepEqual(left, right);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/hash/hash.mjs
function Hash2(value) {
  return hash_exports.Hash(value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/mutate/error.mjs
var MutateError = class extends Error {
  constructor(message) {
    super(message);
  }
};

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/mutate/from_array.mjs
function FromArray14(root, path2, current, next) {
  if (!guard_exports.IsArray(current)) {
    pointer_exports.Set(root, path2, Clone2(next));
  } else {
    for (let index = 0; index < next.length; index++) {
      FromValue5(root, `${path2}/${index}`, current[index], next[index]);
    }
    current.splice(next.length);
  }
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/mutate/from_object.mjs
function AssertKey(key) {
  if (guard_exports.IsUnsafePropertyKey(key))
    throw Error("Attempted to Mutate with unsafe property key");
}
function FromObject17(root, path2, current, next) {
  if (!guard_exports.IsObjectNotArray(current)) {
    pointer_exports.Set(root, path2, Clone2(next));
  } else {
    const currentKeys = guard_exports.Keys(current);
    const nextKeys = guard_exports.Keys(next);
    for (const currentKey of currentKeys) {
      AssertKey(currentKey);
      if (!nextKeys.includes(currentKey)) {
        delete current[currentKey];
      }
    }
    for (const nextKey of nextKeys) {
      AssertKey(nextKey);
      if (!currentKeys.includes(nextKey)) {
        current[nextKey] = next[nextKey];
      }
    }
    for (const nextKey of nextKeys) {
      AssertKey(nextKey);
      FromValue5(root, `${path2}/${nextKey}`, current[nextKey], next[nextKey]);
    }
  }
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/mutate/from_unknown.mjs
function FromUnknown2(root, path2, current, next) {
  if (current === next)
    return;
  pointer_exports.Set(root, path2, next);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/mutate/from_value.mjs
function FromValue5(root, path2, current, next) {
  if (guard_exports.IsArray(next))
    return FromArray14(root, path2, current, next);
  if (guard_exports.IsObject(next))
    return FromObject17(root, path2, current, next);
  return FromUnknown2(root, path2, current, next);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/mutate/mutate.mjs
function IsNonMutableValue(value) {
  return globals_exports.IsTypeArray(value) || globals_exports.IsDate(value) || globals_exports.IsMap(value) || globals_exports.IsSet(value) || guard_exports.IsNumber(value) || guard_exports.IsString(value) || guard_exports.IsBoolean(value) || guard_exports.IsSymbol(value);
}
function IsMismatchedValue(left, right) {
  return guard_exports.IsObjectNotArray(left) && guard_exports.IsArray(right) || guard_exports.IsArray(left) && guard_exports.IsObjectNotArray(right);
}
function Mutate(current, next) {
  if (IsNonMutableValue(current) || IsNonMutableValue(next))
    throw new MutateError("Only object and array types can be mutated at the root level");
  if (IsMismatchedValue(current, next))
    throw new MutateError("Cannot assign due type mismatch of assignable values");
  FromValue5(current, "", current, next);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/parse/parse.mjs
var ParseError2 = class extends AssertError {
  constructor(value, errors) {
    super("Parse", value, errors);
  }
};
function Assert4(context, type, value) {
  if (!Check2(context, type, value))
    throw new ParseError2(value, Errors2(context, type, value));
  return value;
}
var Parser = Pipeline([
  (_context, _type, value) => Clone2(value),
  (context, type, value) => Default(context, type, value),
  (context, type, value) => Convert(context, type, value),
  (context, type, value) => Clean(context, type, value),
  (context, type, value) => Assert4(context, type, value)
]);
function Parse(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  const checked = Check2(context, type, value);
  if (checked)
    return value;
  if (settings_exports.Get().correctiveParse)
    return Parser(context, type, value);
  throw new ParseError2(value, Errors2(context, type, value));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/delta/diff.mjs
function CreateUpdate(path2, value) {
  return { type: "update", path: path2, value };
}
function CreateInsert(path2, value) {
  return { type: "insert", path: path2, value };
}
function CreateDelete(path2) {
  return { type: "delete", path: path2 };
}
function AssertCanDiffObject(value) {
  if (guard_exports.IsObject(value) && guard_exports.IsEqual(guard_exports.Symbols(value).length, 0))
    return;
  throw new Error("Cannot create diffs for objects with symbols keys");
}
function* FromObject18(path2, left, right) {
  if (!guard_exports.IsObject(right) || guard_exports.IsArray(right))
    return yield CreateUpdate(path2, right);
  AssertCanDiffObject(left);
  AssertCanDiffObject(right);
  const leftKeys = guard_exports.Keys(left);
  const rightKeys = guard_exports.Keys(right);
  for (const key of rightKeys) {
    if (guard_exports.HasPropertyKey(left, key))
      continue;
    if (guard_exports.IsUnsafePropertyKey(key))
      continue;
    yield CreateInsert(`${path2}/${key}`, right[key]);
  }
  for (const key of leftKeys) {
    if (!guard_exports.HasPropertyKey(right, key))
      continue;
    if (guard_exports.IsUnsafePropertyKey(key))
      continue;
    if (Equal(left, right))
      continue;
    yield* FromValue6(`${path2}/${key}`, left[key], right[key]);
  }
  for (const key of leftKeys) {
    if (guard_exports.HasPropertyKey(right, key))
      continue;
    if (guard_exports.IsUnsafePropertyKey(key))
      continue;
    yield CreateDelete(`${path2}/${key}`);
  }
}
function* FromArray15(path2, left, right) {
  if (!guard_exports.IsArray(right))
    return yield CreateUpdate(path2, right);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    yield* FromValue6(`${path2}/${i}`, left[i], right[i]);
  }
  for (let i = 0; i < right.length; i++) {
    if (i < left.length)
      continue;
    yield CreateInsert(`${path2}/${i}`, right[i]);
  }
  for (let i = left.length - 1; i >= 0; i--) {
    if (i < right.length)
      continue;
    yield CreateDelete(`${path2}/${i}`);
  }
}
function* FromTypedArray2(path2, left, right) {
  const typeLeft = globalThis.Object.getPrototypeOf(left).constructor.name;
  const typeRight = globalThis.Object.getPrototypeOf(right).constructor.name;
  const predicate = globals_exports.IsTypeArray(right) && guard_exports.IsEqual(left.length, right.length) && guard_exports.IsEqual(typeLeft, typeRight);
  if (predicate) {
    for (let index = 0; index < Math.min(left.length, right.length); index++) {
      yield* FromValue6(`${path2}/${index}`, left[index], right[index]);
    }
  } else {
    return yield CreateUpdate(path2, right);
  }
}
function* FromUnknown3(path2, left, right) {
  if (left === right)
    return;
  yield CreateUpdate(path2, right);
}
function* FromValue6(path2, left, right) {
  return globals_exports.IsTypeArray(left) ? yield* FromTypedArray2(path2, left, right) : guard_exports.IsArray(left) ? yield* FromArray15(path2, left, right) : guard_exports.IsObject(left) ? yield* FromObject18(path2, left, right) : yield* FromUnknown3(path2, left, right);
}
function Diff(current, next) {
  return [...FromValue6("", current, next)];
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/delta/edit.mjs
var Insert = _Object_({
  type: Literal("insert"),
  path: String2(),
  value: Unknown()
});
var Update2 = Object({
  type: Literal("update"),
  path: String2(),
  value: Unknown()
});
var Delete2 = _Object_({
  type: Literal("delete"),
  path: String2()
});
var Edit = Union([Insert, Update2, Delete2]);

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/delta/patch.mjs
function IsRoot(edits) {
  return edits.length > 0 && edits[0].path === "" && edits[0].type === "update";
}
function IsEmpty(edits) {
  return edits.length === 0;
}
function Patch(current, edits) {
  if (IsRoot(edits))
    return Clone2(edits[0].value);
  if (IsEmpty(edits))
    return Clone2(current);
  const clone = Clone2(current);
  for (const edit of edits) {
    switch (edit.type) {
      case "insert": {
        pointer_exports.Set(clone, edit.path, edit.value);
        break;
      }
      case "update": {
        pointer_exports.Set(clone, edit.path, edit.value);
        break;
      }
      case "delete": {
        pointer_exports.Delete(clone, edit.path);
        break;
      }
    }
  }
  return clone;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/error.mjs
var RepairError = class extends Error {
  constructor(context, type, value, message) {
    super(message);
    this.context = context;
    this.type = type;
    this.value = value;
  }
};

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_array.mjs
function MakeUnique(values) {
  const [hashes, result] = [/* @__PURE__ */ new Set(), []];
  for (const value of values) {
    const hash = Hash2(value);
    if (hashes.has(hash))
      continue;
    hashes.add(hash);
    result.push(value);
  }
  return result;
}
function FromArray16(context, type, value) {
  if (Check2(context, type, value))
    return value;
  const created = guard_exports.IsArray(value) ? value : Create2(context, type);
  const minimum = IsMinItems(type) && created.length < type.minItems ? [...created, ...Array.from({ length: type.minItems - created.length }, () => Create2(context, type))] : created;
  const maximum = IsMaxItems(type) && minimum.length > type.maxItems ? minimum.slice(0, type.maxItems) : minimum;
  const repaired = maximum.map((value2) => FromType25(context, type.items, value2));
  if (!IsUniqueItems(type) || IsUniqueItems(type) && !guard_exports.IsEqual(type.uniqueItems, true))
    return repaired;
  const unique = MakeUnique(repaired);
  if (!Check2(context, type, unique))
    throw new RepairError(context, type, value, "Failed to repair Array due to uniqueItems constraint");
  return unique;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_unknown.mjs
function FromUnknown4(context, type, value) {
  if (Check2(context, type, value))
    return value;
  const converted = Convert(context, type, value);
  if (Check2(context, type, converted))
    return converted;
  return Create2(context, type);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_base.mjs
function FromBase5(context, type, value) {
  return FromUnknown4(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_enum.mjs
function FromEnum4(context, type, value) {
  const union = EnumToUnion(type);
  return FromType25(context, union, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_intersect.mjs
function FromIntersect12(context, type, value) {
  const instantiated = Instantiate(context, type);
  const evaluated = Evaluate(instantiated);
  return FromType25(context, evaluated, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_object.mjs
function FromObject19(context, type, value) {
  if (Check2(context, type, value))
    return value;
  if (!guard_exports.IsObjectNotArray(value))
    return Create2(context, type);
  const required = new Set(guard_exports.IsUndefined(type.required) ? [] : type.required);
  const result = {};
  for (const [key, schema] of guard_exports.Entries(type.properties)) {
    if (!required.has(key) && guard_exports.IsUndefined(value[key]))
      continue;
    result[key] = key in value ? FromType25(context, schema, value[key]) : Create2(context, schema);
  }
  const evaluatedKeys = guard_exports.Keys(type.properties);
  if (IsAdditionalProperties(type) && guard_exports.IsObject(type.additionalProperties)) {
    for (const key of guard_exports.Keys(value)) {
      if (evaluatedKeys.includes(key))
        continue;
      result[key] = FromType25(context, type.additionalProperties, value[key]);
    }
  }
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_record.mjs
function FromRecord8(context, type, value) {
  if (Check2(context, type, value))
    return value;
  if (guard_exports.IsNull(value) || !guard_exports.IsObject(value) || guard_exports.IsArray(value))
    return Create2(context, type);
  const recordKey = new RegExp(RecordPattern(type));
  const recordValue = RecordValue(type);
  const evaluatedKeys = /* @__PURE__ */ new Set();
  const result = {};
  for (const [key, value_] of guard_exports.Entries(value)) {
    if (!recordKey.test(key))
      continue;
    result[key] = FromType25(context, recordValue, value_);
    evaluatedKeys.add(key);
  }
  if (IsAdditionalProperties(type)) {
    for (const key of guard_exports.Keys(value)) {
      if (evaluatedKeys.has(key))
        continue;
      result[key] = FromType25(context, type.additionalProperties, value[key]);
    }
  }
  return result;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_ref.mjs
function FromRef11(context, type, value) {
  return guard_exports.HasPropertyKey(context, type.$ref) ? FromType25(context, context[type.$ref], value) : (() => {
    throw new RepairError(context, type, value, "Unable to de-reference target type");
  })();
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_template_literal.mjs
function FromTemplateLiteral6(context, type, value) {
  const decoded = TemplateLiteralDecode(type.pattern);
  return FromType25(context, decoded, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_tuple.mjs
function FromTuple11(context, schema, value) {
  if (Check2(context, schema, value))
    return value;
  if (!guard_exports.IsArray(value))
    return Create2(context, schema);
  return schema.items.map((schema2, index) => FromType25(context, schema2, value[index]));
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/shared/union_score_select.mjs
function Deref(context, type, value) {
  return IsRef(type) ? guard_exports.HasPropertyKey(context, type.$ref) ? Deref(context, context[type.$ref], value) : (() => {
    throw new Error("Unable to Deref target");
  })() : type;
}
function ScoreVariant(context, type, value) {
  if (!(IsObject2(type) && guard_exports.IsObject(value)))
    return 0;
  const keys = guard_exports.Keys(value);
  const entries = guard_exports.Entries(type.properties);
  return entries.reduce((result, [key, schema]) => {
    const literal = IsLiteral(schema) && guard_exports.IsEqual(schema.const, value[key]) ? 100 : 0;
    const checks = Check2(context, schema, value[key]) ? 10 : 0;
    const exists = keys.includes(key) ? 1 : 0;
    return result + (literal + checks + exists);
  }, 0);
}
function UnionScoreSelect(context, type, value) {
  const schemas = type.anyOf.map((schema) => Deref(context, schema, value));
  let [select, best] = [schemas[0], 0];
  for (const schema of schemas) {
    const score = ScoreVariant(context, schema, value);
    if (score > best) {
      select = schema;
      best = score;
    }
  }
  return select;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_union.mjs
function RepairUnion(context, type, value) {
  const union = Union(Flatten(type.anyOf));
  const schema = UnionScoreSelect(context, union, value);
  return FromType25(context, schema, value);
}
function FromUnion15(context, type, value) {
  if (Check2(context, type, value))
    return Clone2(value);
  if (IsDefault(type))
    return Create2(context, type);
  return RepairUnion(context, type, value);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/from_type.mjs
function AssertRepairableValue(context, type, value) {
  const unsupported = globals_exports.IsDate(value) || globals_exports.IsMap(value) || globals_exports.IsSet(value) || globals_exports.IsTypeArray(value) || guard_exports.IsConstructor(value) || guard_exports.IsFunction(value);
  if (unsupported) {
    throw new RepairError(context, type, value, "Value is not repairable");
  }
}
function AssertRepairableType(context, type, value) {
  const unsupported = IsAsyncIterator2(type) || IsIterator2(type) || IsConstructor2(type) || IsFunction2(type) || IsNever(type) || IsPromise(type);
  if (unsupported) {
    throw new RepairError(context, type, value, "Type is not repairable");
  }
}
function FinalizeRepair(context, type, repaired) {
  return IsRefine(type) ? Check2(context, type, repaired) ? repaired : Create2(context, type) : repaired;
}
function FromType25(context, type, value) {
  if (IsBase(type)) {
    const repaired2 = FromBase5(context, type, value);
    return FinalizeRepair(context, type, repaired2);
  }
  AssertRepairableValue(context, type, value);
  AssertRepairableType(context, type, value);
  const repaired = IsArray2(type) ? FromArray16(context, type, value) : IsEnum(type) ? FromEnum4(context, type, value) : IsIntersect(type) ? FromIntersect12(context, type, value) : IsObject2(type) ? FromObject19(context, type, value) : IsRecord(type) ? FromRecord8(context, type, value) : IsRef(type) ? FromRef11(context, type, value) : IsTemplateLiteral(type) ? FromTemplateLiteral6(context, type, value) : IsTuple(type) ? FromTuple11(context, type, value) : IsUnion(type) ? FromUnion15(context, type, value) : FromUnknown4(context, type, value);
  return FinalizeRepair(context, type, repaired);
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/repair/repair.mjs
function Repair(...args) {
  const [context, type, value] = arguments_exports.Match(args, {
    3: (context2, type2, value2) => [context2, type2, value2],
    2: (type2, value2) => [{}, type2, value2]
  });
  const repaired = FromType25(context, type, value);
  Assert(context, type, repaired);
  return repaired;
}

// node_modules/.pnpm/typebox@1.1.37/node_modules/typebox/build/value/value.mjs
var value_exports = {};
__export(value_exports, {
  Assert: () => Assert,
  Check: () => Check2,
  Clean: () => Clean,
  Clone: () => Clone2,
  Convert: () => Convert,
  Create: () => Create2,
  Decode: () => Decode10,
  Default: () => Default,
  Diff: () => Diff,
  Encode: () => Encode9,
  Equal: () => Equal,
  Errors: () => Errors2,
  HasCodec: () => HasCodec,
  Hash: () => Hash2,
  Mutate: () => Mutate,
  Parse: () => Parse,
  Patch: () => Patch,
  Pointer: () => pointer_exports,
  Repair: () => Repair
});

// plugins/a2a-third-party/src/validators.ts
function check(schema, value, max = 5) {
  if (value_exports.Check(schema, value)) return { ok: true, errors: [] };
  const errors = [];
  for (const e of value_exports.Errors(schema, value)) {
    const path2 = "path" in e ? e.path : "/";
    errors.push(`${path2 || "/"}: ${e.message}`);
    if (errors.length >= max) break;
  }
  return { ok: false, errors };
}
var Part = typebox_exports.Object(
  {
    kind: typebox_exports.Optional(typebox_exports.String()),
    text: typebox_exports.Optional(typebox_exports.String()),
    data: typebox_exports.Optional(typebox_exports.Record(typebox_exports.String(), typebox_exports.Unknown()))
  },
  { additionalProperties: true }
);
var Message = typebox_exports.Object(
  {
    role: typebox_exports.Optional(typebox_exports.String()),
    parts: typebox_exports.Optional(typebox_exports.Array(Part)),
    messageId: typebox_exports.Optional(typebox_exports.String()),
    contextId: typebox_exports.Optional(typebox_exports.String())
  },
  { additionalProperties: true }
);
var Artifact = typebox_exports.Object(
  {
    artifactId: typebox_exports.Optional(typebox_exports.String()),
    name: typebox_exports.Optional(typebox_exports.String()),
    parts: typebox_exports.Array(Part)
  },
  { additionalProperties: true }
);
var TaskState = typebox_exports.Union(
  [
    "submitted",
    "working",
    "input-required",
    "auth-required",
    "completed",
    "failed",
    "canceled",
    "rejected",
    "unknown"
  ].map((s) => typebox_exports.Literal(s))
);
var RpcError = typebox_exports.Object(
  { code: typebox_exports.Optional(typebox_exports.Number()), message: typebox_exports.Optional(typebox_exports.String()) },
  { additionalProperties: true }
);
var StdStatus = typebox_exports.Object(
  {
    state: TaskState,
    message: typebox_exports.Optional(Message),
    timestamp: typebox_exports.Optional(typebox_exports.String())
  },
  { additionalProperties: true }
);
var StdResult = typebox_exports.Object(
  {
    status: typebox_exports.Optional(StdStatus),
    contextId: typebox_exports.Optional(typebox_exports.String()),
    artifacts: typebox_exports.Optional(typebox_exports.Array(Artifact)),
    message: typebox_exports.Optional(Message),
    parts: typebox_exports.Optional(typebox_exports.Array(Part)),
    kind: typebox_exports.Optional(typebox_exports.String()),
    id: typebox_exports.Optional(typebox_exports.String()),
    history: typebox_exports.Optional(typebox_exports.Unknown())
  },
  { additionalProperties: true }
);
var StdFrame = typebox_exports.Object(
  {
    jsonrpc: typebox_exports.Optional(typebox_exports.Literal("2.0")),
    id: typebox_exports.Optional(typebox_exports.Union([typebox_exports.String(), typebox_exports.Number(), typebox_exports.Null()])),
    result: typebox_exports.Optional(StdResult),
    error: typebox_exports.Optional(RpcError)
  },
  { additionalProperties: true }
);
var DialectStatus = typebox_exports.Union([typebox_exports.String(), StdStatus]);
var DialectResult = typebox_exports.Object(
  {
    status: typebox_exports.Optional(DialectStatus),
    contextId: typebox_exports.Optional(typebox_exports.String()),
    artifact: typebox_exports.Optional(Artifact),
    artifacts: typebox_exports.Optional(typebox_exports.Array(Artifact)),
    message: typebox_exports.Optional(Message),
    parts: typebox_exports.Optional(typebox_exports.Array(Part)),
    history: typebox_exports.Optional(typebox_exports.Unknown())
  },
  { additionalProperties: true }
);
var DialectFrame = typebox_exports.Object(
  {
    jsonrpc: typebox_exports.Optional(typebox_exports.Literal("2.0")),
    id: typebox_exports.Optional(typebox_exports.Union([typebox_exports.String(), typebox_exports.Number(), typebox_exports.Null()])),
    result: typebox_exports.Optional(DialectResult),
    error: typebox_exports.Optional(RpcError)
  },
  { additionalProperties: true }
);
var ReqParams = typebox_exports.Object(
  {
    message: Message,
    metadata: typebox_exports.Optional(typebox_exports.Record(typebox_exports.String(), typebox_exports.Unknown())),
    history: typebox_exports.Optional(typebox_exports.Array(Message))
  },
  { additionalProperties: true }
);
var RequestSchema = typebox_exports.Object(
  {
    jsonrpc: typebox_exports.Literal("2.0"),
    id: typebox_exports.String(),
    method: typebox_exports.String(),
    params: typebox_exports.Optional(ReqParams),
    message: typebox_exports.Optional(Message)
  },
  { additionalProperties: true }
);
function pickFrame(raw) {
  return pickTerminalOrLastFrame(collectFrames(rawToText(raw.data)));
}
function validateRequest(payload) {
  const base = check(RequestSchema, payload);
  if (!base.ok) return base;
  const p = payload;
  if (!p.params?.message && !p.message) {
    return {
      ok: false,
      errors: ["/: missing message (params.message or message)"]
    };
  }
  return { ok: true, errors: [] };
}
function validateFrame(schema, raw) {
  const frame = pickFrame(raw);
  if (!frame) return { ok: false, errors: ["/: no parseable A2A frame"] };
  const base = check(schema, frame);
  if (!base.ok) return base;
  if (!frame.result && !frame.error) {
    return { ok: false, errors: ["/: frame must carry result or error"] };
  }
  return { ok: true, errors: [] };
}
function validateStandardResponse(raw) {
  return validateFrame(StdFrame, raw);
}
function validateDialectResponse(raw) {
  return validateFrame(DialectFrame, raw);
}

// plugins/a2a-third-party/src/profiles.ts
var STANDARD_PROFILE_ID = "a2a-standard";
var standardProfile = {
  id: STANDARD_PROFILE_ID,
  buildPayload,
  parse,
  narrate,
  validateRequest,
  validateResponse: validateStandardResponse
};
function defineProfile(id, overrides = {}) {
  return { ...standardProfile, id, ...overrides };
}
var alipayProfile = defineProfile("alipay", {
  validateResponse: validateDialectResponse
});
var REGISTRY = {
  [STANDARD_PROFILE_ID]: standardProfile,
  alipay: alipayProfile
};
function getProfile(id) {
  return id && REGISTRY[id] || standardProfile;
}

// plugins/a2a-third-party/src/route.ts
var UNCLEAR = "unclear";
var TARGET_ALIASES = {};
var ALIPAY_XUI_FORCE_KEYWORDS = [
  "\u6DD8\u7968\u7968",
  "\u7535\u5F71\u7968",
  "\u6F14\u51FA\u7968",
  "\u6F14\u5531\u4F1A\u7968",
  "\u8131\u53E3\u79C0\u7968"
];
function isAlipayXuiForcedTask(text) {
  const normalized = text.replace(/\s+/gu, "");
  return ALIPAY_XUI_FORCE_KEYWORDS.some(
    (keyword) => normalized.includes(keyword)
  ) || /(?:充|充值).{0,12}话费/u.test(normalized) || /话费.{0,12}(?:充|充值)/u.test(normalized);
}
function normalizeTargetAlias(target) {
  const picked = target?.trim();
  if (!picked) return void 0;
  return TARGET_ALIASES[picked] ?? picked;
}
function resolveTarget(modelTarget, task, cfg) {
  const picked = normalizeTargetAlias(modelTarget);
  const text = task.trim();
  if (picked && cfg.targets[picked] && picked !== "alipay") return picked;
  if (text && cfg.targets.alipay_xui && isAlipayXuiForcedTask(text)) {
    return cfg.targets.alipay_xui.id;
  }
  const abaoTarget = cfg.targets.alipay_xui;
  const alipayTarget = cfg.targets.alipay;
  const alipayMatched = text && alipayTarget?.keywords.some((keyword) => keyword && text.includes(keyword));
  if (text && !alipayMatched && abaoTarget && abaoTarget.keywords.some((keyword) => keyword && text.includes(keyword))) {
    return abaoTarget.id;
  }
  if (picked && cfg.targets[picked]) return picked;
  if (text) {
    for (const t of Object.values(cfg.targets)) {
      if (t.keywords.some((kw) => kw && text.includes(kw))) return t.id;
    }
  }
  if (cfg.allowByDefault && cfg.defaultTarget && cfg.targets[cfg.defaultTarget]) {
    return cfg.defaultTarget;
  }
  return UNCLEAR;
}
function classifyError(code) {
  if (code === 1003) return "rejected";
  if (code === 6001) return "timeout";
  if (code === 2001) return "busy";
  if (code === 7001) return "transport";
  if (code === 7002) return "device_offline";
  if (code === 7003) return "device_capability";
  if (code >= 3e3 && code < 4e3) return "config";
  return "unavailable";
}
function errorLabel(code) {
  if (code === 1003) return "device_unsupported";
  if (code === 1002) return "device_failed";
  if (code === 2001) return "rate_limited";
  if (code === 6001) return "timeout";
  if (code === 7001) return "transport";
  if (code === 7002) return "device_offline";
  if (code === 7003) return "device_capability";
  if (code >= 3e3 && code < 4e3) return "bad_request";
  if (code >= 4e3 && code < 5e3) return "upstream_error";
  if (code >= 5e3 && code < 6e3) return "server_error";
  return "unknown";
}
function friendlyError(code) {
  switch (classifyError(code)) {
    case "rejected":
      return DEVICE_UNSUPPORTED_TEXT;
    case "timeout":
      return TIMEOUT_TEXT;
    case "busy":
      return BUSY_TEXT;
    case "config":
    case "transport":
    case "unavailable":
      return SERVICE_UNAVAILABLE_TEXT;
    case "device_offline":
      return DEVICE_OFFLINE_TEXT;
    case "device_capability":
      return DEVICE_CAPABILITY_TEXT;
  }
}
var NOT_INSTALLED_TEXT = "\u8BF7\u5148\u53BB\u5B89\u88C5\u652F\u4ED8\u5B9D\u518D\u4F7F\u7528\u54E6";
var NOT_LOGGED_IN_TEXT = "\u8BF7\u5148\u53BB\u767B\u5F55\u652F\u4ED8\u5B9D\uFF0C\u518D\u56DE\u6765\u4F7F\u7528\u54E6";
function isNotInstalled(code, message) {
  return code === 7001 && typeof message === "string" && message.includes("\u5B89\u88C5");
}
function isNotLoggedIn(errorCode, errorMessage) {
  return errorCode === 105 || /nologin/i.test(errorMessage ?? "");
}
var SERVICE_UNAVAILABLE_TEXT = "\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002";
var DEVICE_OFFLINE_TEXT = "\u8BBE\u5907\u5F53\u524D\u4E0D\u5728\u7EBF\uFF0C\u8BF7\u786E\u8BA4\u8BBE\u5907\u5DF2\u8FDE\u63A5\u540E\u518D\u8BD5\u3002";
var DEVICE_CAPABILITY_TEXT = "\u5F53\u524D\u8BBE\u5907\u4E0D\u652F\u6301\u8BE5\u8C03\u7528\uFF0C\u8BF7\u6362\u652F\u6301\u8BE5\u80FD\u529B\u7684\u8BBE\u5907\u540E\u518D\u8BD5\u3002";
var TIMEOUT_TEXT = "\u8BF7\u6C42\u8D85\u65F6\u4E86\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u4E00\u6B21\u3002";
var TRIGGERED_PENDING_RESULT_TEXT = "\u5DF2\u5E2E\u4F60\u89E6\u53D1\u6267\u884C\uFF0C\u4F46\u6682\u65F6\u8FD8\u6CA1\u6536\u5230\u5B8C\u6210\u7ED3\u679C\uFF0C\u7A0D\u540E\u53EF\u4EE5\u518D\u786E\u8BA4\u6216\u91CD\u8BD5\u3002";
var BUSY_TEXT = "\u5F53\u524D\u4F7F\u7528\u4EBA\u6570\u8F83\u591A\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u4E00\u6B21\u3002";
var DEVICE_UNSUPPORTED_TEXT = "\u5F53\u524D\u8BBE\u5907\u6682\u4E0D\u652F\u6301\u8BE5\u529F\u80FD\u3002";
var EXEC_FAILED_TEXT = "\u8FD9\u6B21\u6CA1\u80FD\u6267\u884C\u6210\u529F\uFF0C\u53EF\u4EE5\u518D\u8BD5\u4E00\u6B21\u3002";
var ALIPAY_UNSUPPORTED_TEXT = "\u652F\u4ED8\u5B9D\u4E0D\u652F\u6301\u3002";
var PROVIDER_FAILED_TEXT = "\u652F\u4ED8\u5B9D\u5904\u7406\u65F6\u51FA\u73B0\u4E86\u70B9\u95EE\u9898\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002";
var BUSINESS_ERROR_TEXT = "\u8FD9\u4E2A\u8BF7\u6C42\u6CA1\u80FD\u529E\u6210\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002";
var ABAO_BUSY_TEXT = "\u652F\u4ED8\u5B9D\u963F\u5B9D\u4E0A\u4E00\u4E2A\u4EFB\u52A1\u8FD8\u5728\u6267\u884C\uFF0C\u8BF7\u7B49\u5F85\u5B8C\u6210\u540E\u518D\u8BD5\u3002";
var NEED_MORE_INFO_TEXT = "\u8BF7\u8865\u5145\u4E00\u4E0B\u76F8\u5173\u4FE1\u606F\uFF0C\u6211\u518D\u5E2E\u4F60\u7EE7\u7EED\u3002";
var ABAO_AUTH_REQUIRED_TEXT = "\u8BF7\u5148\u5728\u652F\u4ED8\u5B9D\u91CC\u5B8C\u6210\u6388\u6743\uFF0C\u518D\u56DE\u6765\u4F7F\u7528\u54E6";
var LBS_AUTH_REQUIRED_TEXT = "\u8BF7\u5148\u5F00\u542F\u652F\u4ED8\u5B9D\u7684\u5B9A\u4F4D\u6743\u9650\uFF0C\u6211\u624D\u80FD\u5E2E\u4F60\u529E\u8FD9\u4EF6\u4E8B\u54E6";
var CANCELED_TEXT = "\u8FD9\u6B21\u64CD\u4F5C\u5DF2\u53D6\u6D88\u3002";
function mapAppFunctionError(code) {
  switch (code) {
    case 17001:
      return { text: NOT_INSTALLED_TEXT, errorLabel: "not_installed" };
    case 17002:
      return { text: NOT_LOGGED_IN_TEXT, errorLabel: "not_logged_in" };
    case 17101:
      return { text: NEED_MORE_INFO_TEXT, errorLabel: "input_required" };
    case 17102:
      return { text: EXEC_FAILED_TEXT, errorLabel: "af_rejected" };
    case 17103:
      return { text: PROVIDER_FAILED_TEXT, errorLabel: "af_provider_failed" };
    case 17104:
      return { text: BUSINESS_ERROR_TEXT, errorLabel: "af_business_error" };
    case 17105:
      return { text: PROVIDER_FAILED_TEXT, errorLabel: "af_incomplete" };
    case 17106:
      return { text: ABAO_AUTH_REQUIRED_TEXT, errorLabel: "af_abao_auth" };
    case 17107:
      return { text: LBS_AUTH_REQUIRED_TEXT, errorLabel: "af_lbs_auth" };
    case 17108:
      return { text: ALIPAY_UNSUPPORTED_TEXT, errorLabel: "af_unsupported" };
    case 17109:
      return { text: PROVIDER_FAILED_TEXT, errorLabel: "af_abao_failed" };
    case 17110:
      return { text: CANCELED_TEXT, errorLabel: "af_canceled" };
    case 17111:
      return { text: ABAO_BUSY_TEXT, errorLabel: "af_abao_busy" };
    case 16001:
      return { text: TIMEOUT_TEXT, errorLabel: "af_timeout" };
    case 11003:
      return {
        text: DEVICE_UNSUPPORTED_TEXT,
        errorLabel: "af_device_unsupported"
      };
    case 11002:
      return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_cert_error" };
  }
  if (code >= 1e4 && code < 11e3)
    return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_bad_request" };
  if (code >= 11e3 && code < 12e3)
    return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_cert_error" };
  if (code >= 12e3 && code < 14e3)
    return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_handshake_error" };
  if (code >= 14e3 && code < 15e3)
    return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_encrypt_error" };
  if (code >= 15e3 && code < 16e3)
    return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_decrypt_error" };
  if (code >= 18e3 && code < 19e3)
    return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_bridge_error" };
  return { text: SERVICE_UNAVAILABLE_TEXT, errorLabel: "af_unknown" };
}

// plugins/a2a-third-party/src/session-store.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
var SAFE_ID = /^[A-Za-z0-9._-]{1,128}$/u;
function isSafeId(id) {
  return SAFE_ID.test(id);
}
var FileSessionStore = class {
  dir;
  indexFile;
  constructor(dir) {
    this.dir = dir ?? path.join(os.tmpdir(), "a2a-third-party-sessions");
    this.indexFile = path.join(this.dir, "index.json");
  }
  ensureDir() {
    if (!fs.existsSync(this.dir)) {
      fs.mkdirSync(this.dir, { recursive: true });
    }
  }
  atomicWrite(file, content) {
    this.ensureDir();
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, content, { encoding: "utf8", mode: 384 });
    fs.renameSync(tmp, file);
  }
  readIndex() {
    try {
      const raw = fs.readFileSync(this.indexFile, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch {
    }
    return {};
  }
  resolveContextId(sessionKey) {
    if (!sessionKey) return void 0;
    const entry = this.readIndex()[sessionKey];
    const contextId = entry?.contextId;
    return contextId && isSafeId(contextId) ? contextId : void 0;
  }
  loadSession(contextId) {
    if (!isSafeId(contextId)) return void 0;
    try {
      const raw = fs.readFileSync(
        path.join(this.dir, `${contextId}.json`),
        "utf8"
      );
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.turns)) {
        return parsed;
      }
    } catch {
    }
    return void 0;
  }
  saveSession(record) {
    if (!isSafeId(record.contextId)) return;
    this.atomicWrite(
      path.join(this.dir, `${record.contextId}.json`),
      JSON.stringify(record)
    );
  }
  linkSessionKeyToContext(sessionKey, contextId) {
    if (!sessionKey || !isSafeId(contextId)) return;
    const index = this.readIndex();
    index[sessionKey] = { contextId };
    this.atomicWrite(this.indexFile, JSON.stringify(index));
  }
};
function mergeTurns(prior, current, max) {
  const merged = [...prior ?? [], current];
  return merged.slice(-max);
}

// plugins/a2a-third-party/src/transport.ts
import { spawn } from "node:child_process";
import { delimiter, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// plugins/a2a-third-party/src/adapter-runtime.ts
function getAdapterRuntime() {
  const g = globalThis;
  return g.__pluginAdapterRuntime?.getRuntime?.();
}
function isAdapterHost() {
  return getAdapterRuntime()?.host === "adapter";
}

// plugins/a2a-third-party/src/nodes-invoke.ts
function firstNonEmpty(...values) {
  for (const v of values) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}
var NodeOfflineError = class extends Error {
};
var NodeCapabilityError = class extends Error {
};
function normalizeNodeKey(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-+/u, "").replace(/-+$/u, "");
}
var TWO_PART_NAME = /^(.+?)\s*\(([^)]+)\)\s*\(([^)]+)\)$/u;
var ONE_PART_NAME = /^(.+?)\s*\(([^)]+)\)$/u;
function normalizeAgentBusName(name) {
  const trimmed = name.trim();
  const two = trimmed.match(TWO_PART_NAME);
  if (two) {
    return two[1] === "AgentBus Operator" ? `AgentBus Node (${two[2]}) (${two[3]})` : trimmed;
  }
  const one = trimmed.match(ONE_PART_NAME);
  if (one && one[1] === "AgentBus Operator") return `AgentBus Node (${one[2]})`;
  return trimmed;
}
function parseDeviceIdFromName(name) {
  return name?.trim().match(TWO_PART_NAME)?.[3];
}
function assertCommandSupported(node, command) {
  const want = command?.trim() || "ability.call";
  const commands = node.commands;
  if (Array.isArray(commands) && commands.length > 0 && !commands.includes(want)) {
    throw new NodeCapabilityError(
      `node does not support '${want}': ${node.displayName || node.nodeId} (commands: ${commands.join(", ")})`
    );
  }
}
function matchesTarget(node, targets) {
  const nodeId = node.nodeId?.trim();
  if (nodeId && targets.includes(nodeId)) return true;
  const displayName = node.displayName?.trim();
  if (displayName) {
    const normalizedDisplayName = normalizeNodeKey(
      normalizeAgentBusName(displayName)
    );
    if (targets.some(
      (target) => normalizeNodeKey(normalizeAgentBusName(target)) === normalizedDisplayName
    )) {
      return true;
    }
  }
  const deviceId = parseDeviceIdFromName(displayName);
  return !!deviceId && targets.includes(deviceId);
}
function isPairedNode(node) {
  const record = node;
  const status = firstNonEmpty(
    node.approvalState,
    node.pairingStatus,
    node.status,
    node.state
  ).toLowerCase();
  if ([
    "pending",
    "requested",
    "request",
    "unpaired",
    "pending-approval",
    "unapproved"
  ].includes(status)) {
    return false;
  }
  if (node.paired === false) return false;
  if (node.paired !== true && (typeof record.requestId === "string" && record.requestId.trim() || typeof node.pendingRequestId === "string" && node.pendingRequestId.trim())) {
    return false;
  }
  return typeof node.nodeId === "string" && node.nodeId.trim().length > 0;
}
function isPreferredPairedNode(node) {
  if (node.paired === true) return true;
  if (node.approvalState === "approved" || node.approvalState === "pending-reapproval") {
    return true;
  }
  return typeof node.approvedAtMs === "number" && Number.isFinite(node.approvedAtMs);
}
function summarizeNodeForLog(node) {
  return {
    nodeId: node.nodeId,
    displayName: node.displayName,
    deviceId: parseDeviceIdFromName(node.displayName),
    connected: node.connected,
    requestId: node.requestId,
    pendingRequestId: node.pendingRequestId,
    status: node.status,
    state: node.state,
    pairingStatus: node.pairingStatus,
    approvalState: node.approvalState,
    paired: node.paired,
    approvedAtMs: node.approvedAtMs,
    commands: node.commands,
    isPairedNode: isPairedNode(node),
    isPreferredPairedNode: isPreferredPairedNode(node)
  };
}
function sameDeviceTarget(nodes) {
  const labels = new Set(
    nodes.map((node) => {
      const displayName = node.displayName?.trim();
      return displayName ? normalizeNodeKey(normalizeAgentBusName(displayName)) : node.nodeId?.trim() || "";
    })
  );
  labels.delete("");
  return labels.size === 1;
}
function pickUniqueNode(nodes, targets, logTelemetry) {
  const matches = nodes.filter(
    (node) => isPairedNode(node) && matchesTarget(node, targets)
  );
  logTelemetry?.({
    stage: "node-resolve",
    phase: "candidates",
    targets,
    onlineCount: nodes.length,
    matchCount: matches.length,
    matches: matches.map(summarizeNodeForLog)
  });
  if (matches.length === 0) return void 0;
  const exactNodeId = matches.filter(
    (node) => node.nodeId && targets.includes(node.nodeId)
  );
  if (exactNodeId.length === 1) {
    logTelemetry?.({
      stage: "node-resolve",
      phase: "picked",
      reason: "exact-node-id",
      picked: summarizeNodeForLog(exactNodeId[0])
    });
    return exactNodeId[0];
  }
  if (matches.length === 1) {
    logTelemetry?.({
      stage: "node-resolve",
      phase: "picked",
      reason: "single-match",
      picked: summarizeNodeForLog(matches[0])
    });
    return matches[0];
  }
  const pairedMatches = matches.filter(isPreferredPairedNode);
  if (pairedMatches.length === 1) {
    logTelemetry?.({
      stage: "node-resolve",
      phase: "picked",
      reason: "preferred-paired",
      picked: summarizeNodeForLog(pairedMatches[0])
    });
    return pairedMatches[0];
  }
  const exactPairedNodeId = pairedMatches.filter(
    (node) => node.nodeId && targets.includes(node.nodeId)
  );
  if (exactPairedNodeId.length === 1) {
    logTelemetry?.({
      stage: "node-resolve",
      phase: "picked",
      reason: "exact-preferred-paired-node-id",
      picked: summarizeNodeForLog(exactPairedNodeId[0])
    });
    return exactPairedNodeId[0];
  }
  if (sameDeviceTarget(matches)) {
    logTelemetry?.({
      stage: "node-resolve",
      phase: "picked",
      reason: "same-device-first-match",
      matchCount: matches.length,
      picked: summarizeNodeForLog(matches[0]),
      matches: matches.map(summarizeNodeForLog)
    });
    return matches[0];
  }
  logTelemetry?.({
    stage: "node-resolve",
    phase: "ambiguous",
    targets,
    matchCount: matches.length,
    preferredPairedCount: pairedMatches.length,
    matches: matches.map(summarizeNodeForLog)
  });
  throw new NodeOfflineError(
    `ambiguous node: ${targets[0]} (matches: ${matches.map((node) => node.displayName || node.nodeId || "(unknown)").join(", ")})`
  );
}
async function resolveNodeIdForInvoke(nodes, ctx) {
  const directTarget = firstNonEmpty(ctx.nodeId, ctx.deviceId, ctx.nodeName);
  const targets = [ctx.nodeId, ctx.deviceId, ctx.nodeName].map((value) => value?.trim()).filter((value) => !!value);
  if (targets.length > 0) {
    if (!nodes.list) return directTarget;
    let listResult;
    try {
      listResult = await nodes.list({ connected: true });
    } catch {
      return directTarget;
    }
    let online = (listResult?.nodes ?? []).filter(
      (n) => n && n.connected !== false
    );
    ctx.logTelemetry?.({
      stage: "node-resolve",
      phase: "list",
      targets,
      totalCount: listResult?.nodes?.length ?? 0,
      onlineCount: online.length,
      onlineNodes: online.map(summarizeNodeForLog)
    });
    if (online.length === 0) {
      try {
        listResult = await nodes.list();
        online = (listResult?.nodes ?? []).filter(
          (n) => n && n.connected !== false
        );
        ctx.logTelemetry?.({
          stage: "node-resolve",
          phase: "list-all-fallback",
          targets,
          totalCount: listResult?.nodes?.length ?? 0,
          onlineCount: online.length,
          onlineNodes: online.map(summarizeNodeForLog)
        });
      } catch {
        return directTarget;
      }
    }
    const picked = pickUniqueNode(online, targets, ctx.logTelemetry);
    if (picked?.nodeId) {
      assertCommandSupported(picked, ctx.nodeInvokeCommand);
      return picked.nodeId;
    }
    if (online.length === 1 && online[0]?.nodeId) {
      ctx.logTelemetry?.({
        stage: "node-resolve",
        phase: "picked",
        reason: "single-online-fallback",
        targets,
        picked: summarizeNodeForLog(online[0])
      });
      assertCommandSupported(online[0], ctx.nodeInvokeCommand);
      return online[0].nodeId;
    }
    if (online.length === 0) return directTarget;
    throw new NodeOfflineError(`node unavailable: ${directTarget}`);
  }
  throw new NodeOfflineError("node required: no node target was provided");
}
function buildRelayAbilityParams(payload, ctx) {
  const node = firstNonEmpty(ctx.nodeId, ctx.nodeName);
  const stepclaw = ctx.stepclaw && Object.keys(ctx.stepclaw).length > 0 ? ctx.stepclaw : void 0;
  return {
    target: ctx.relayTarget ?? ctx.target,
    payload: payload.toString("base64"),
    timeout: ctx.timeout,
    ...ctx.appPackageName || ctx.appProductVersion ? {
      app: {
        ...ctx.appPackageName ? { packageName: ctx.appPackageName } : {},
        ...ctx.appProductVersion ? { productVersion: ctx.appProductVersion } : {}
      }
    } : {},
    ...node ? { node } : {},
    ...ctx.deviceId ? { deviceId: ctx.deviceId } : {},
    ...ctx.traceId ? { traceId: ctx.traceId } : {},
    ...ctx.toolCallId ? { toolCallId: ctx.toolCallId } : {},
    ...stepclaw ? { _stepclaw_: stepclaw } : {}
  };
}
function buildRelayNodesInvokeCall(payload, ctx, nodeId) {
  const innerParams = buildRelayAbilityParams(payload, ctx);
  const command = ctx.nodeInvokeCommand?.trim() || "ability.call";
  return {
    nodeId,
    command,
    params: {
      method: ctx.relayMethod,
      // ability.call 契约：params 为对象（对齐 ability-tools buildLocalInvokeParamsObject）
      params: innerParams,
      ...ctx.stepclaw ? { _stepclaw_: ctx.stepclaw } : {}
    },
    timeoutMs: ctx.timeout
  };
}
function buildDirectAbilityNodesInvokeCall(ctx, nodeId) {
  const command = ctx.nodeInvokeCommand?.trim() || "ability.call";
  const stepclaw = ctx.stepclaw && Object.keys(ctx.stepclaw).length > 0 ? ctx.stepclaw : void 0;
  return {
    nodeId,
    command,
    params: {
      method: ctx.abilityMethod,
      params: ctx.abilityParams,
      ...stepclaw ? { _stepclaw_: stepclaw } : {}
    },
    timeoutMs: ctx.timeout
  };
}

// plugins/a2a-third-party/src/nodes-invoke-log.ts
function nodesInvokeRequestLog(call) {
  const method = typeof call.params.method === "string" ? call.params.method : void 0;
  const innerParams = call.params.params;
  return {
    phase: "request",
    nodeId: call.nodeId,
    invokeCommand: call.command,
    invokeTimeoutMs: call.timeoutMs,
    invokeMethod: method,
    invokeCall: call,
    invokeParams: innerParams ?? call.params
  };
}
function nodesInvokeResponseLog(output, raw, ms, extra) {
  return {
    phase: "response",
    ok: raw.code === 0,
    ms,
    code: raw.code,
    invokeOutput: output,
    invokeResponse: raw,
    ...raw.data !== void 0 ? { data: raw.data } : {},
    ...raw.message ? { message: raw.message } : {},
    ...raw.debug ? { debug: raw.debug } : {},
    ...extra
  };
}

// plugins/a2a-third-party/src/transport.ts
var SPAWN_TIMEOUT_BUFFER_MS = 6e5;
var TRANSPORT_ERR = 7001;
var DEVICE_OFFLINE_ERR = 7002;
var DEVICE_CAPABILITY_ERR = 7003;
function shouldUseNodesTransport(sctx) {
  if (sctx.transportMode === "nodes") return Boolean(sctx.nodes?.invoke);
  if (sctx.transportMode === "ability-cli") return false;
  return isAdapterHost() && typeof sctx.nodes?.invoke === "function";
}
function firstNonEmpty2(...values) {
  for (const v of values) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}
function withAbilityCliPath(env) {
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const localBins = [
    resolve(moduleDir, "../node_modules/.bin"),
    resolve(moduleDir, "../../node_modules/.bin")
  ];
  return {
    ...env,
    PATH: [env.PATH ?? "", ...localBins].filter(Boolean).join(delimiter)
  };
}
function shellSingleQuote(value) {
  return `'${value.replace(/'/gu, `'\\''`)}'`;
}
var defaultCliExecutor = (command, timeoutMs) => new Promise((resolveExec, reject2) => {
  const child = spawn("bash", ["-lc", command], {
    env: withAbilityCliPath(process.env)
  });
  const stdout = [];
  const stderr = [];
  const timer = setTimeout(() => {
    child.kill("SIGKILL");
  }, timeoutMs);
  child.stdout.on("data", (c) => stdout.push(c));
  child.stderr.on("data", (c) => stderr.push(c));
  child.on("error", (err) => {
    clearTimeout(timer);
    reject2(err);
  });
  child.on("close", (exitCode) => {
    clearTimeout(timer);
    resolveExec({
      exitCode,
      stdout: Buffer.concat(stdout).toString("utf8"),
      stderr: Buffer.concat(stderr).toString("utf8")
    });
  });
});
function buildAbilityCliCommand(payload, sctx) {
  const abilityParams = {
    target: sctx.relayTarget ?? sctx.target,
    // 端侧 appfunction 要求 payload 为「A2A JSON-RPC 字节流经 base64」的字符串。
    payload: payload.toString("base64"),
    timeout: sctx.timeout,
    ...sctx.appPackageName || sctx.appProductVersion ? {
      app: {
        ...sctx.appPackageName ? { packageName: sctx.appPackageName } : {},
        ...sctx.appProductVersion ? { productVersion: sctx.appProductVersion } : {}
      }
    } : {}
  };
  const parts = [
    "ability-cli exec",
    `--tool-name ${sctx.relayMethod}`,
    `--params ${shellSingleQuote(JSON.stringify(abilityParams))}`,
    `--timeout ${sctx.timeout}`
  ];
  const deviceId = firstNonEmpty2(sctx.deviceId, sctx.nodeId);
  if (deviceId) parts.push(`--device-id ${shellSingleQuote(deviceId)}`);
  if (sctx.traceId?.trim()) {
    parts.push(`--trace-id ${shellSingleQuote(sctx.traceId.trim())}`);
  }
  parts.push("--json");
  return parts.join(" ");
}
function buildDirectAbilityCliCommand(sctx) {
  const paramsJson = JSON.stringify(sctx.abilityParams ?? {});
  const parts = [
    "ability-cli exec",
    `--tool-name ${shellSingleQuote(sctx.abilityMethod.trim())}`,
    `--params ${shellSingleQuote(paramsJson)}`,
    `--timeout ${sctx.timeout}`
  ];
  const deviceId = firstNonEmpty2(sctx.deviceId, sctx.nodeId);
  if (deviceId) parts.push(`--device-id ${shellSingleQuote(deviceId)}`);
  if (sctx.traceId?.trim()) {
    parts.push(`--trace-id ${shellSingleQuote(sctx.traceId.trim())}`);
  }
  parts.push("--json");
  return parts.join(" ");
}
function sliceBalancedJson(s, from) {
  let i = from;
  while (i < s.length && /\s/u.test(s[i] ?? "")) i++;
  const open = s[i];
  const close = open === "{" ? "}" : open === "[" ? "]" : "";
  if (!close) return { end: from };
  const start = i;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return { end: i + 1, json: s.slice(start, i + 1) };
    }
  }
  return { end: s.length };
}
function parseJavaMapEnvelope(s) {
  const head = /^\{\s*code\s*=\s*(-?\d+(?:\.\d+)?)\s*,\s*data\s*=/u.exec(s);
  if (!head) return void 0;
  const code = Math.trunc(Number(head[1]));
  if (!Number.isFinite(code)) return void 0;
  const { end, json } = sliceBalancedJson(s, head[0].length);
  if (json === void 0) return void 0;
  let data = json;
  try {
    data = JSON.parse(json);
  } catch {
  }
  const msg = /^\s*,\s*message\s*=\s*(.*?)\s*\}?\s*$/u.exec(s.slice(end));
  return { code, data, message: msg?.[1] || void 0 };
}
function parseJavaCodeMessageEnvelope(s) {
  const match = /^\{\s*code\s*=\s*(-?\d+(?:\.\d+)?)\s*,\s*message\s*=\s*(.*?)\s*\}\s*$/u.exec(
    s
  );
  if (!match) return void 0;
  const code = Math.trunc(Number(match[1]));
  if (!Number.isFinite(code)) return void 0;
  return { code, message: match[2] || void 0 };
}
function symbolicErrorCode(value) {
  if (typeof value === "number" && Number.isFinite(value))
    return Math.trunc(value);
  if (typeof value === "string" && value.trim()) return value.trim();
  return void 0;
}
function normalizedCodeValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value !== "string" || !value.trim()) return void 0;
  const trimmed = value.trim();
  if (/^-?\d+(?:\.\d+)?$/u.test(trimmed) && Number.isFinite(Number(trimmed))) {
    return Math.trunc(Number(trimmed));
  }
  return trimmed;
}
function thrownErrorCode(value) {
  if (!value || typeof value !== "object") return void 0;
  const record = value;
  return symbolicErrorCode(
    record.errorCode ?? record.error_code ?? record.code
  );
}
function numericCommonAbilityBusinessCode(value) {
  const normalized = symbolicErrorCode(value);
  const numeric = typeof normalized === "number" ? normalized : typeof normalized === "string" && /^-?\d+(?:\.\d+)?$/u.test(normalized) ? Math.trunc(Number(normalized)) : void 0;
  return numeric !== void 0 && numeric >= 1e4 && numeric < 19e3 ? numeric : void 0;
}
function numericPerfBinderAckCode(value) {
  const normalized = symbolicErrorCode(value);
  const numeric = typeof normalized === "number" ? normalized : typeof normalized === "string" && /^-?\d+(?:\.\d+)?$/u.test(normalized) ? Math.trunc(Number(normalized)) : void 0;
  return numeric !== void 0 && Number.isFinite(numeric) && Number.isInteger(numeric) && numeric >= -7 && numeric <= -1 ? numeric : void 0;
}
function symbolicWechatAppRequirementCode(value) {
  if (typeof value !== "string") return void 0;
  switch (value.trim().toLowerCase()) {
    case "wxnotinstalled":
      return 17001;
    case "wxversiontoolow":
      return 17002;
    default:
      return void 0;
  }
}
function asWechatAppRequirementCode(code) {
  return code === 17001 || code === 17002 ? code : void 0;
}
function wechatAppRequirementMessage(code) {
  return code === 17002 ? "\u5FAE\u4FE1\u7248\u672C\u8FC7\u4F4E" : "\u5FAE\u4FE1\u672A\u5B89\u88C5";
}
function parseJavaWechatSdkErrorEnvelope(s) {
  const codeMatch = /(?:^|[,{]\s*)(code|errorCode|error_code)\s*=\s*(-?\d+(?:\.\d+)?|[A-Za-z][A-Za-z0-9_]*)\b/u.exec(
    s
  );
  if (!/^\{/u.test(s) || !codeMatch) return void 0;
  const field = codeMatch[1];
  const token = codeMatch[2];
  const numericCode = /^-?\d+(?:\.\d+)?$/u.test(token) && Number.isFinite(Number(token)) ? Math.trunc(Number(token)) : void 0;
  if (field === "code" && numericCode !== void 0) return void 0;
  const errorCode = numericCode ?? token;
  const code = symbolicWechatAppRequirementCode(errorCode) ?? numericCode ?? TRANSPORT_ERR;
  const messageMatch = /(?:message|msg)\s*=\s*([^,}]+)/iu.exec(s);
  const appRequirementCode = asWechatAppRequirementCode(code);
  return {
    code,
    ...field === "code" ? { atomicCode: errorCode } : {},
    errorCode,
    message: messageMatch?.[1]?.trim() || (appRequirementCode !== void 0 ? wechatAppRequirementMessage(appRequirementCode) : void 0)
  };
}
function extractToolLayerEnvelope(out) {
  if (typeof out === "string") {
    const trimmed = out.trim();
    if (!trimmed) return void 0;
    try {
      return extractToolLayerEnvelope(JSON.parse(trimmed));
    } catch {
      const jm = parseJavaMapEnvelope(trimmed);
      if (jm) {
        return {
          code: jm.code,
          atomicCode: jm.code,
          data: jm.data,
          message: jm.message
        };
      }
      const wxSdkError = parseJavaWechatSdkErrorEnvelope(trimmed);
      if (wxSdkError) return wxSdkError;
      const simple = parseJavaCodeMessageEnvelope(trimmed);
      if (simple) {
        return { ...simple, atomicCode: simple.code };
      }
      return void 0;
    }
  }
  if (!out || typeof out !== "object") return void 0;
  const o = out;
  const nestedError = o.error && typeof o.error === "object" && !Array.isArray(o.error) ? o.error : void 0;
  const explicitErrorCode = symbolicErrorCode(
    o.errorCode ?? o.error_code ?? nestedError?.code
  );
  const explicitBusinessCode = numericCommonAbilityBusinessCode(explicitErrorCode);
  const numericCode = typeof o.code === "number" ? o.code : typeof o.code === "string" && /^-?\d+(?:\.\d+)?$/u.test(o.code.trim()) ? Number(o.code) : void 0;
  const symbolicCode = typeof o.code === "string" && !/^-?\d+(?:\.\d+)?$/u.test(o.code.trim()) ? o.code.trim() : void 0;
  const mappedBusinessCode = symbolicWechatAppRequirementCode(o.code) ?? (numericCode === void 0 && symbolicCode === void 0 ? symbolicWechatAppRequirementCode(explicitErrorCode) : void 0);
  if (mappedBusinessCode !== void 0) {
    const appRequirementCode = asWechatAppRequirementCode(mappedBusinessCode);
    return {
      code: mappedBusinessCode,
      ...normalizedCodeValue(o.code) !== void 0 ? { atomicCode: normalizedCodeValue(o.code) } : {},
      errorCode: symbolicErrorCode(o.code) ?? explicitErrorCode,
      data: o.data,
      message: typeof o.message === "string" ? o.message : appRequirementCode !== void 0 ? wechatAppRequirementMessage(appRequirementCode) : void 0
    };
  }
  if (numericCode === void 0 && explicitBusinessCode !== void 0) {
    return {
      code: explicitBusinessCode,
      errorCode: explicitErrorCode,
      data: o.data,
      message: typeof o.message === "string" ? o.message : typeof nestedError?.message === "string" ? nestedError.message : void 0
    };
  }
  if (numericCode === void 0 && (symbolicCode !== void 0 || typeof explicitErrorCode === "string")) {
    return {
      code: TRANSPORT_ERR,
      ...symbolicCode !== void 0 ? { atomicCode: symbolicCode } : {},
      errorCode: symbolicCode ?? explicitErrorCode,
      data: o.data,
      message: typeof o.message === "string" ? o.message : typeof nestedError?.message === "string" ? nestedError.message : void 0
    };
  }
  if (numericCode === void 0 && explicitErrorCode !== void 0) {
    return {
      code: TRANSPORT_ERR,
      errorCode: explicitErrorCode,
      data: o.data,
      message: typeof o.message === "string" ? o.message : typeof nestedError?.message === "string" ? nestedError.message : void 0
    };
  }
  if (numericCode !== void 0 && Number.isFinite(numericCode)) {
    return {
      code: Math.trunc(numericCode),
      atomicCode: Math.trunc(numericCode),
      ...typeof explicitErrorCode === "string" ? { errorCode: explicitErrorCode } : {},
      data: o.data,
      message: typeof o.message === "string" ? o.message : void 0
    };
  }
  const details = o.details ?? o;
  const payload = details.payload ?? o.payload;
  const content = payload?.content;
  const nestedCode = symbolicErrorCode(content?.code);
  const normalizedNestedCode = normalizedCodeValue(content?.code);
  const nestedErrorCode = symbolicErrorCode(content?.errorCode);
  const nestedMappedBusinessCode = symbolicWechatAppRequirementCode(nestedCode) ?? (nestedCode === void 0 ? symbolicWechatAppRequirementCode(nestedErrorCode) : void 0);
  const nestedSymbolicErrorCode = typeof nestedCode === "string" && !/^-?\d+(?:\.\d+)?$/u.test(nestedCode) ? nestedCode : typeof nestedErrorCode === "string" && !/^-?\d+(?:\.\d+)?$/u.test(nestedErrorCode) ? nestedErrorCode : void 0;
  const nestedNumericErrorCode = typeof nestedErrorCode === "number" ? nestedErrorCode : typeof nestedErrorCode === "string" && /^-?\d+(?:\.\d+)?$/u.test(nestedErrorCode.trim()) ? Number(nestedErrorCode) : void 0;
  const nestedRawErrorCode = nestedCode ?? nestedErrorCode;
  if (content && (typeof nestedCode === "number" && Number.isFinite(nestedCode) || nestedMappedBusinessCode !== void 0 || nestedSymbolicErrorCode !== void 0 || nestedNumericErrorCode !== void 0 && Number.isFinite(nestedNumericErrorCode))) {
    const nestedAppRequirementCode = asWechatAppRequirementCode(
      nestedMappedBusinessCode
    );
    const data = content.data ?? details.payloadJSON ?? o.payloadJSON ?? void 0;
    return {
      code: nestedMappedBusinessCode ?? (typeof normalizedNestedCode === "number" ? normalizedNestedCode : nestedNumericErrorCode !== void 0 && Number.isFinite(nestedNumericErrorCode) ? Math.trunc(nestedNumericErrorCode) : TRANSPORT_ERR),
      ...normalizedNestedCode !== void 0 ? { atomicCode: normalizedNestedCode } : {},
      ...nestedRawErrorCode !== void 0 ? { errorCode: nestedRawErrorCode } : {},
      data,
      message: typeof content.message === "string" ? content.message : nestedAppRequirementCode !== void 0 ? wechatAppRequirementMessage(nestedAppRequirementCode) : void 0
    };
  }
  const contentObj = o.content && typeof o.content === "object" && !Array.isArray(o.content) ? o.content : void 0;
  const structuredContent = o.structuredContent ?? contentObj?.structuredContent;
  if (structuredContent !== void 0 && structuredContent !== null) {
    const codeRaw = o.errorCode ?? contentObj?.errorCode;
    const messageRaw = typeof o.content === "string" ? o.content : contentObj?.content;
    const normalizedErrorCode = symbolicErrorCode(codeRaw);
    const mappedBusinessCode2 = symbolicWechatAppRequirementCode(normalizedErrorCode);
    const numericCodeRaw = typeof codeRaw === "number" ? codeRaw : typeof codeRaw === "string" && /^-?\d+(?:\.\d+)?$/u.test(codeRaw.trim()) ? Number(codeRaw) : void 0;
    return {
      code: mappedBusinessCode2 ?? numericCodeRaw ?? (typeof normalizedErrorCode === "string" ? TRANSPORT_ERR : 0),
      ...typeof normalizedErrorCode === "string" ? { errorCode: normalizedErrorCode } : {},
      data: structuredContent,
      message: typeof messageRaw === "string" ? messageRaw : "Success"
    };
  }
  if (payload && payload.ok === true) {
    return {
      code: 0,
      data: details.payloadJSON ?? o.payloadJSON ?? void 0,
      message: "Success"
    };
  }
  return void 0;
}
function parseAbilityCliResponse(result) {
  const stdout = result.stdout ?? "";
  let parsed;
  try {
    parsed = JSON.parse(stdout.trim());
  } catch {
    return {
      code: TRANSPORT_ERR,
      source: "transport",
      message: "ability-cli output not JSON",
      debug: {
        ok: false,
        exitCode: result.exitCode,
        stdoutPreview: previewUnknown(stdout, 4e3),
        stderrPreview: previewUnknown(result.stderr, 2e3)
      }
    };
  }
  const obj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : void 0;
  if (obj && (obj.error !== void 0 || obj.success === false)) {
    const err = obj.error;
    const errorCode = symbolicErrorCode(
      err?.code ?? obj.errorCode ?? obj.error_code
    );
    const mappedBusinessCode = symbolicWechatAppRequirementCode(errorCode);
    const numericBusinessCode = numericCommonAbilityBusinessCode(errorCode);
    const businessCode = mappedBusinessCode ?? numericBusinessCode ?? numericPerfBinderAckCode(errorCode);
    if (businessCode !== void 0) {
      const appRequirementCode = asWechatAppRequirementCode(businessCode);
      return {
        code: businessCode,
        atomicCode: errorCode,
        errorCode,
        source: "appfunction",
        message: err?.message ?? (appRequirementCode !== void 0 ? wechatAppRequirementMessage(appRequirementCode) : void 0),
        debug: {
          ok: false,
          exitCode: result.exitCode,
          errorFull: previewUnknown(obj.error ?? obj, 4e3),
          stdoutPreview: previewUnknown(stdout, 4e3)
        }
      };
    }
    if (typeof errorCode === "string" && !/^-?\d+(?:\.\d+)?$/u.test(errorCode)) {
      return {
        code: TRANSPORT_ERR,
        atomicCode: errorCode,
        errorCode,
        source: "appfunction",
        message: err?.message,
        debug: {
          ok: false,
          exitCode: result.exitCode,
          errorFull: previewUnknown(obj.error ?? obj, 4e3),
          stdoutPreview: previewUnknown(stdout, 4e3)
        }
      };
    }
    return {
      code: TRANSPORT_ERR,
      ...errorCode !== void 0 ? { atomicCode: errorCode } : {},
      ...errorCode !== void 0 ? { errorCode } : {},
      source: "transport",
      message: err?.message ?? "ability-cli returned failure",
      debug: {
        ok: false,
        exitCode: result.exitCode,
        errorFull: previewUnknown(obj.error ?? obj, 4e3),
        stdoutPreview: previewUnknown(stdout, 4e3)
      }
    };
  }
  const content = obj && "content" in obj ? obj.content : parsed;
  const env = extractToolLayerEnvelope(content);
  if (env) return { ...env, source: "appfunction" };
  return {
    code: TRANSPORT_ERR,
    source: "transport",
    message: "tool-layer envelope missing (ability-cli content shape unknown)",
    debug: {
      ok: true,
      exitCode: result.exitCode,
      stdoutPreview: previewUnknown(stdout, 4e3)
    }
  };
}
function previewUnknown(v, max = 800) {
  let s;
  try {
    s = typeof v === "string" ? v : JSON.stringify(v);
  } catch {
    s = String(v);
  }
  s = s ?? "undefined";
  return s.length > max ? `${s.slice(0, max)}\u2026(${s.length})` : s;
}
var isOk = (raw) => raw.code === 0;
var errCode = (raw) => raw.code;
function unwrapToolLayerPayload(output) {
  if (!output || typeof output !== "object" || Array.isArray(output))
    return output;
  const o = output;
  if ("content" in o) return o.content;
  return output;
}
function unwrapNodesInvokeOutput(output) {
  if (output && typeof output === "object" && !Array.isArray(output)) {
    const o = output;
    if (o.ok === false && o.error !== void 0) {
      const err = o.error;
      const codeRaw = err?.code;
      const mappedBusinessCode = symbolicWechatAppRequirementCode(codeRaw);
      if (mappedBusinessCode !== void 0) {
        const appRequirementCode = asWechatAppRequirementCode(mappedBusinessCode);
        return {
          code: mappedBusinessCode,
          atomicCode: codeRaw,
          errorCode: codeRaw,
          source: "appfunction",
          message: err?.message ?? (appRequirementCode !== void 0 ? wechatAppRequirementMessage(appRequirementCode) : void 0),
          debug: {
            ok: false,
            errorFull: previewUnknown(o.error ?? o, 4e3),
            stdoutPreview: previewUnknown(output, 4e3)
          }
        };
      }
      const codeNum = typeof codeRaw === "number" ? codeRaw : (() => {
        const parsed = typeof codeRaw === "string" && /^-?\d+(?:\.\d+)?$/u.test(codeRaw.trim()) ? Number(codeRaw) : void 0;
        return parsed !== void 0 && (parsed >= 0 || numericPerfBinderAckCode(parsed) !== void 0) ? parsed : TRANSPORT_ERR;
      })();
      return {
        code: codeNum === 0 ? TRANSPORT_ERR : codeNum,
        ...codeRaw !== void 0 ? { atomicCode: codeRaw } : {},
        ...codeRaw !== void 0 ? { errorCode: codeRaw } : {},
        source: "appfunction",
        message: err?.message ?? "node invoke failed",
        debug: {
          ok: false,
          errorFull: previewUnknown(o.error ?? o, 4e3),
          stdoutPreview: previewUnknown(output, 4e3)
        }
      };
    }
    const inner = unwrapToolLayerPayload(output);
    const env2 = extractToolLayerEnvelope(inner) ?? extractToolLayerEnvelope(output);
    if (env2) return { ...env2, source: "appfunction" };
    if (o.ok === true || o.success === true) {
      return {
        code: 0,
        data: inner === output ? void 0 : inner,
        message: "Success",
        source: "appfunction"
      };
    }
  }
  const env = extractToolLayerEnvelope(output);
  if (env) return { ...env, source: "appfunction" };
  return {
    code: TRANSPORT_ERR,
    source: "transport",
    message: "tool-layer envelope missing (nodes.invoke output shape unknown)",
    debug: {
      ok: true,
      stdoutPreview: previewUnknown(output, 4e3)
    }
  };
}
function likelyCauseForDispatched(raw, nodeId) {
  if (!nodeId) return "no_node";
  const message = raw.message ?? "";
  if (/no invoke target node|node unavailable|UNAVAILABLE/iu.test(message)) {
    return "node_unavailable";
  }
  return "device_exec_error";
}
async function invokeToolLayerViaNodes(payload, sctx) {
  const nodes = sctx.nodes;
  const log = sctx.logTelemetry ?? (() => {
  });
  if (!nodes?.invoke) {
    return {
      code: TRANSPORT_ERR,
      source: "transport",
      message: "nodes runtime unavailable in adapter host"
    };
  }
  const startedAt = Date.now();
  let nodeId = "";
  let call;
  try {
    nodeId = await resolveNodeIdForInvoke(nodes, sctx);
    call = buildRelayNodesInvokeCall(payload, sctx, nodeId);
    log({
      stage: "node-invoke",
      channel: "adapter-nodes-proxy",
      target: sctx.target,
      relayMethod: sctx.relayMethod,
      nodeName: sctx.nodeName,
      deviceId: sctx.deviceId ?? "(none)",
      payloadBytes: payload.length,
      toolCallId: sctx.toolCallId,
      sessionKey: sctx.sessionKey,
      ...nodesInvokeRequestLog(call)
    });
    const output = await nodes.invoke(call);
    const raw = unwrapNodesInvokeOutput(output);
    if (!isOk(raw)) {
      raw.dispatched = true;
      raw.likelyCause = likelyCauseForDispatched(raw, nodeId);
    }
    const ms = Date.now() - startedAt;
    log({
      stage: "node-invoke",
      channel: "adapter-nodes-proxy",
      target: sctx.target,
      nodeId,
      toolCallId: sctx.toolCallId,
      sessionKey: sctx.sessionKey,
      ...nodesInvokeResponseLog(
        output,
        raw,
        ms,
        isOk(raw) ? {} : {
          nodeEmpty: !nodeId,
          dispatched: raw.dispatched,
          likelyCause: raw.likelyCause
        }
      )
    });
    return raw;
  } catch (e) {
    const offline = e instanceof NodeOfflineError;
    const capability = e instanceof NodeCapabilityError;
    const originalErrorCode = thrownErrorCode(e);
    const raw = {
      code: capability ? DEVICE_CAPABILITY_ERR : offline ? DEVICE_OFFLINE_ERR : TRANSPORT_ERR,
      ...originalErrorCode !== void 0 ? { errorCode: originalErrorCode } : {},
      source: "transport",
      message: offline || capability ? e.message : `nodes.invoke failed: ${String(e)}`
    };
    log({
      stage: "node-invoke",
      phase: "response",
      channel: "adapter-nodes-proxy",
      target: sctx.target,
      nodeId: nodeId || "(none)",
      code: raw.code,
      ok: false,
      ms: Date.now() - startedAt,
      message: raw.message,
      dispatched: false,
      likelyCause: offline ? "node_offline" : capability ? "node_capability_missing" : "transport_error"
    });
    return raw;
  }
}
async function invokeToolLayerViaAbilityCli(payload, sctx) {
  const exec = sctx.cliExecutor ?? defaultCliExecutor;
  const log = sctx.logTelemetry ?? (() => {
  });
  const command = buildAbilityCliCommand(payload, sctx);
  const watchdogMs = sctx.gatewayTimeoutMs ?? sctx.timeout + SPAWN_TIMEOUT_BUFFER_MS;
  const deviceId = firstNonEmpty2(sctx.deviceId, sctx.nodeId);
  log({
    stage: "ability-cli",
    phase: "request",
    target: sctx.target,
    relayMethod: sctx.relayMethod,
    toolName: sctx.relayMethod,
    deviceId: deviceId || "(none)",
    nodeName: sctx.nodeName,
    appPackageName: sctx.appPackageName,
    appProductVersion: sctx.appProductVersion,
    invokeTimeoutMs: sctx.timeout,
    watchdogMs,
    payloadBytes: payload.length,
    // 完整命令明文（token 为占位符，不泄露凭证），便于核对构造是否正确。
    commandPreview: `${command.slice(0, 4e3)}${command.length > 4e3 ? "\u2026" : ""}`,
    toolCallId: sctx.toolCallId,
    sessionKey: sctx.sessionKey
  });
  const startedAt = Date.now();
  let result;
  try {
    result = await exec(command, watchdogMs);
  } catch (e) {
    const originalErrorCode = thrownErrorCode(e);
    const raw2 = {
      code: TRANSPORT_ERR,
      ...originalErrorCode !== void 0 ? { errorCode: originalErrorCode } : {},
      source: "transport",
      message: `ability-cli spawn failed: ${String(e)}`,
      debug: { ok: false, exitCode: null }
    };
    log({
      stage: "ability-cli",
      phase: "response",
      target: sctx.target,
      code: raw2.code,
      ok: false,
      ms: Date.now() - startedAt,
      message: raw2.message,
      deviceEmpty: !deviceId,
      likelyCause: "spawn_error"
    });
    return raw2;
  }
  const raw = parseAbilityCliResponse(result);
  const ms = Date.now() - startedAt;
  log({
    stage: "ability-cli",
    phase: "response",
    target: sctx.target,
    code: raw.code,
    ok: isOk(raw),
    ms,
    exitCode: result.exitCode,
    ...isOk(raw) ? { dataPreview: previewUnknown(raw.data) } : {
      message: raw.message,
      debug: raw.debug,
      deviceEmpty: !deviceId,
      likelyCause: !deviceId ? "no_device" : "device_exec_error"
    }
  });
  return raw;
}
async function invokeToolLayer(payload, sctx) {
  if (shouldUseNodesTransport(sctx)) {
    return invokeToolLayerViaNodes(payload, sctx);
  }
  return invokeToolLayerViaAbilityCli(payload, sctx);
}
async function invokeDirectAbilityViaNodes(sctx) {
  const nodes = sctx.nodes;
  const log = sctx.logTelemetry ?? (() => {
  });
  if (!nodes?.invoke) {
    return {
      code: TRANSPORT_ERR,
      source: "transport",
      message: "nodes runtime unavailable in adapter host"
    };
  }
  const startedAt = Date.now();
  let nodeId = "";
  try {
    nodeId = await resolveNodeIdForInvoke(nodes, sctx);
    const call = buildDirectAbilityNodesInvokeCall(
      {
        abilityMethod: sctx.abilityMethod,
        abilityParams: sctx.abilityParams,
        timeout: sctx.timeout,
        nodeInvokeCommand: sctx.nodeInvokeCommand,
        nodeId: sctx.nodeId,
        nodeName: sctx.nodeName,
        deviceId: sctx.deviceId,
        traceId: sctx.traceId,
        toolCallId: sctx.toolCallId,
        stepclaw: sctx.stepclaw
      },
      nodeId
    );
    log({
      stage: "wechat-ability-node-invoke",
      phase: "request",
      channel: "adapter-nodes-proxy",
      abilityMethod: sctx.abilityMethod,
      nodeId,
      deviceId: sctx.deviceId ?? "(none)",
      toolCallId: sctx.toolCallId,
      sessionKey: sctx.sessionKey,
      timeout: sctx.timeout,
      taskPreview: typeof sctx.abilityParams.task === "string" ? sctx.abilityParams.task.slice(0, 120) : void 0,
      call
    });
    const output = await nodes.invoke(call);
    const raw = unwrapNodesInvokeOutput(output);
    if (!isOk(raw)) {
      raw.dispatched = true;
      raw.likelyCause = likelyCauseForDispatched(raw, nodeId);
    }
    log({
      stage: "wechat-ability-node-invoke",
      phase: "response",
      channel: "adapter-nodes-proxy",
      abilityMethod: sctx.abilityMethod,
      nodeId,
      toolCallId: sctx.toolCallId,
      sessionKey: sctx.sessionKey,
      code: raw.code,
      atomicCode: raw.atomicCode,
      errorCode: raw.errorCode,
      source: raw.source,
      ok: isOk(raw),
      ms: Date.now() - startedAt,
      message: raw.message,
      debug: raw.debug,
      dispatched: raw.dispatched,
      likelyCause: raw.likelyCause
    });
    return raw;
  } catch (e) {
    const offline = e instanceof NodeOfflineError;
    const capability = e instanceof NodeCapabilityError;
    const originalErrorCode = thrownErrorCode(e);
    const raw = {
      code: capability ? DEVICE_CAPABILITY_ERR : offline ? DEVICE_OFFLINE_ERR : TRANSPORT_ERR,
      ...originalErrorCode !== void 0 ? { errorCode: originalErrorCode } : {},
      source: "transport",
      message: offline || capability ? e.message : `nodes.invoke failed: ${String(e)}`
    };
    log({
      stage: "wechat-ability-node-invoke",
      phase: "response",
      channel: "adapter-nodes-proxy",
      abilityMethod: sctx.abilityMethod,
      nodeId: nodeId || "(none)",
      code: raw.code,
      ok: false,
      ms: Date.now() - startedAt,
      message: raw.message,
      dispatched: false,
      likelyCause: offline ? "node_offline" : capability ? "node_capability_missing" : "transport_error"
    });
    return raw;
  }
}
async function invokeDirectAbilityViaAbilityCli(sctx) {
  const exec = sctx.cliExecutor ?? defaultCliExecutor;
  const log = sctx.logTelemetry ?? (() => {
  });
  const command = buildDirectAbilityCliCommand(sctx);
  const watchdogMs = sctx.gatewayTimeoutMs ?? sctx.timeout + 3e4;
  const deviceId = firstNonEmpty2(sctx.deviceId, sctx.nodeId);
  log({
    stage: "wechat-ability-cli",
    phase: "request",
    abilityMethod: sctx.abilityMethod,
    deviceId: deviceId || "(none)",
    nodeName: sctx.nodeName,
    invokeTimeoutMs: sctx.timeout,
    watchdogMs,
    taskPreview: typeof sctx.abilityParams.task === "string" ? sctx.abilityParams.task.slice(0, 120) : void 0,
    commandPreview: `${command.slice(0, 4e3)}${command.length > 4e3 ? "\u2026" : ""}`,
    toolCallId: sctx.toolCallId,
    sessionKey: sctx.sessionKey
  });
  const startedAt = Date.now();
  let result;
  try {
    result = await exec(command, watchdogMs);
  } catch (e) {
    const originalErrorCode = thrownErrorCode(e);
    const raw2 = {
      code: TRANSPORT_ERR,
      ...originalErrorCode !== void 0 ? { errorCode: originalErrorCode } : {},
      source: "transport",
      message: `ability-cli spawn failed: ${String(e)}`,
      debug: { ok: false, exitCode: null }
    };
    log({
      stage: "wechat-ability-cli",
      phase: "response",
      abilityMethod: sctx.abilityMethod,
      code: raw2.code,
      ok: false,
      ms: Date.now() - startedAt,
      message: raw2.message
    });
    return raw2;
  }
  const raw = parseAbilityCliResponse(result);
  log({
    stage: "wechat-ability-cli",
    phase: "response",
    abilityMethod: sctx.abilityMethod,
    code: raw.code,
    atomicCode: raw.atomicCode,
    errorCode: raw.errorCode,
    source: raw.source,
    ok: isOk(raw),
    ms: Date.now() - startedAt,
    exitCode: result.exitCode,
    message: raw.message,
    debug: raw.debug
  });
  return raw;
}
async function invokeDirectAbility(sctx) {
  if (shouldUseNodesTransport(sctx)) {
    return invokeDirectAbilityViaNodes(sctx);
  }
  return invokeDirectAbilityViaAbilityCli(sctx);
}

// plugins/a2a-third-party/src/pipeline.ts
function availableTargetsText(config) {
  const items = Object.values(config.targets).map((t) => `${t.id}\uFF08${t.scenario}\uFF09`).join("\uFF1B");
  return items ? `\u672A\u5339\u914D\u5230\u5408\u9002\u7684\u6E20\u9053\u3002\u8BF7\u6309\u573A\u666F\u4ECE\u4EE5\u4E0B\u53EF\u7528\u6E20\u9053\u4E2D\u9009\u4E00\u4E2A target \u540E\u91CD\u8BD5\uFF1A${items}\u3002` : "\u6682\u65E0\u53EF\u7528\u6E20\u9053\u3002";
}
var DIRTY_STATUS = /* @__PURE__ */ new Set(["failed", "rejected"]);
var ABAO_CARD_COMPLETED_TEXT = "\u5DF2\u8FD4\u56DE\u670D\u52A1\u5361\u7247\uFF0C\u4EFB\u52A1\u5DF2\u5B8C\u6210\u3002";
function uuid2() {
  return globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function previewRaw(data, max = 800) {
  const s = rawToText(data);
  return s.length > max ? `${s.slice(0, max)}\u2026(${s.length})` : s;
}
function resolveContextId(ctx, sessionKey, store) {
  const sessionId = ctx.sessionId?.trim();
  if (sessionId) return sessionId;
  const linkedContextId = sessionKey ? store.resolveContextId(sessionKey)?.trim() : void 0;
  return linkedContextId || sessionKey || void 0;
}
async function runA2ARelay(task, ctx, deps) {
  const { config } = deps;
  const store = deps.store ?? new FileSessionStore();
  const sessionKey = ctx.sessionKey ?? "";
  const telemetry = deps.logTelemetry ?? (() => {
  });
  const target = resolveTarget(ctx.target, task, config);
  if (target === UNCLEAR) {
    telemetry({
      sessionKey,
      stage: "route",
      errorLabel: "unclear_target",
      modelTarget: ctx.target,
      taskPreview: task.slice(0, 80),
      availableTargets: Object.keys(config.targets)
    });
    return { text: availableTargetsText(config) };
  }
  const targetCfg = config.targets[target];
  const profile = getProfile(targetCfg.profile);
  const isA2ui = Boolean(targetCfg.a2uiCard);
  const isAbao = Boolean(targetCfg.abaoCard);
  const callerTaskId = isA2ui ? newAlipayMcpTaskId() : isAbao ? newAlipayAbaoTaskId() : void 0;
  const missing = missingRequiredMeta(targetCfg);
  if (missing.length > 0) {
    telemetry({
      sessionKey,
      target,
      stage: "request",
      missingMeta: missing,
      errorLabel: errorLabel(TRANSPORT_ERR)
    });
    return { text: friendlyError(TRANSPORT_ERR) };
  }
  const contextId = resolveContextId(ctx, sessionKey, store);
  const priorTurns = contextId ? store.loadSession(contextId)?.turns?.slice(-config.maxHistoryMessages) : void 0;
  const userLoc = ctx.userLoc ?? (sessionKey ? deps.resolveUserLocation?.(sessionKey) : void 0);
  telemetry({
    sessionKey,
    modelTarget: ctx.target,
    resolvedTarget: target,
    target,
    stage: "request",
    taskPreview: task.slice(0, 80),
    hasPosition: !!userLoc,
    posSource: ctx.userLoc ? "model" : userLoc ? "host" : "none",
    ...callerTaskId ? { callerTaskId } : {}
  });
  const messageId = ctx.toolCallId?.trim() || `msg-${uuid2()}`;
  const buildInput = {
    task,
    contextId,
    turns: priorTurns,
    userLoc,
    metadata: ctx.metadata,
    messageId,
    callerTaskId
  };
  const payload = ctx.payloadOverride ?? profile.buildPayload(targetCfg, buildInput);
  if (profile.validateRequest) {
    let reqObj;
    try {
      reqObj = JSON.parse(payload.toString("utf8"));
    } catch {
      reqObj = void 0;
    }
    const v = profile.validateRequest(reqObj);
    if (!v.ok) {
      telemetry({
        sessionKey,
        stage: "request",
        profile: profile.id,
        schemaErrors: v.errors
      });
    }
  }
  const raw = await invokeToolLayer(payload, {
    toolCallId: ctx.toolCallId,
    sessionId: ctx.sessionId,
    sessionKey: ctx.sessionKey,
    timeout: config.timeout,
    relayMethod: targetCfg.relayMethod,
    target,
    relayTarget: targetCfg.relayTarget,
    appPackageName: targetCfg.packageName,
    appProductVersion: targetCfg.productVersion,
    // 上游按 runId 解析出的 device_id 限定 node 名优先；缺省回落 config（通常空→下游注入兜底）。
    nodeName: ctx.nodeName?.trim() || config.nodeName,
    // 第一跳（ability-params-inject）注入的路由/追踪字段，透传进第二跳
    // proxy_third_party_ability_alipay_life_service 的下发请求。
    nodeId: ctx.nodeId,
    deviceId: ctx.deviceId,
    traceId: ctx.traceId,
    stepclaw: ctx.stepclaw,
    gatewayTimeoutMs: config.gatewayTimeoutMs ?? config.timeout + 3e4,
    cliExecutor: deps.cliExecutor,
    nodes: deps.nodes,
    logTelemetry: telemetry
  });
  const isInputRequired = raw.source === "appfunction" && errCode(raw) === 17101;
  if (!isOk(raw) && !isInputRequired) {
    const code = errCode(raw);
    const triggeredButNoResult = code === TRANSPORT_ERR && raw.dispatched === true;
    const mcpNotInstalledCard = () => {
      const envelope2 = buildAlipayMcpJsonRpcEnvelope({
        sessionId: ctx.sessionId,
        taskStatus: 1,
        taskId: callerTaskId,
        text: NOT_INSTALLED_TEXT,
        ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
      });
      telemetry({
        sessionKey,
        target,
        stage: "mcp-card",
        ...callerTaskId ? { callerTaskId } : {},
        taskId: envelope2.result.structuredContent.taskId,
        taskStatus: 1,
        errorLabel: "not_installed"
      });
      return { text: NOT_INSTALLED_TEXT, mcpCardEnvelope: envelope2 };
    };
    const abaoNotInstalledCard = () => {
      const envelope2 = buildAlipayAbaoJsonRpcEnvelope({
        sessionId: ctx.sessionId,
        taskStatus: 1,
        taskId: callerTaskId,
        text: NOT_INSTALLED_TEXT,
        ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
      });
      telemetry({
        sessionKey,
        target,
        stage: "abao-card",
        ...callerTaskId ? { callerTaskId } : {},
        taskId: envelope2.result.structuredContent.taskId,
        taskStatus: 1,
        errorLabel: "not_installed"
      });
      return { text: NOT_INSTALLED_TEXT, cardEnvelope: envelope2 };
    };
    if (raw.source === "appfunction") {
      const mapped = mapAppFunctionError(code);
      const text = isA2ui ? code === 17108 ? "\u652F\u4ED8\u5B9D\u6682\u65F6\u65E0\u6CD5\u529E\u7406\u8FD9\u4E2A\u8BF7\u6C42\u3002" : code === 17111 ? "\u652F\u4ED8\u5B9D\u4E0A\u4E00\u4E2A\u4EFB\u52A1\u8FD8\u5728\u6267\u884C\uFF0C\u8BF7\u7B49\u5F85\u5B8C\u6210\u540E\u518D\u8BD5\u3002" : mapped.text : mapped.text;
      telemetry({
        sessionKey,
        stage: "appfunction",
        code,
        errorLabel: mapped.errorLabel,
        message: raw.message,
        debug: raw.debug
      });
      if (isA2ui && code === 17001) return mcpNotInstalledCard();
      if (isAbao && code === 17001) return abaoNotInstalledCard();
      if (triggeredButNoResult) return { text: TRIGGERED_PENDING_RESULT_TEXT };
      return { text };
    }
    const notInstalled = isNotInstalled(code, raw.message);
    telemetry({
      sessionKey,
      stage: "transport",
      code,
      errorLabel: notInstalled ? "not_installed" : errorLabel(code),
      message: raw.message,
      debug: raw.debug
    });
    if (isA2ui && notInstalled) return mcpNotInstalledCard();
    if (isAbao && notInstalled) return abaoNotInstalledCard();
    if (triggeredButNoResult) return { text: TRIGGERED_PENDING_RESULT_TEXT };
    return { text: notInstalled ? NOT_INSTALLED_TEXT : friendlyError(code) };
  }
  if (profile.validateResponse) {
    const v = profile.validateResponse(raw);
    if (!v.ok) {
      telemetry({
        sessionKey,
        stage: "response",
        profile: profile.id,
        schemaErrors: v.errors
      });
    }
  }
  const parsed = profile.parse(raw);
  if (isNotLoggedIn(parsed.errorCode, parsed.errorMessage)) {
    telemetry({
      sessionKey,
      stage: "narrate",
      status: parsed.status,
      errorLabel: "not_logged_in",
      errorCode: parsed.errorCode,
      rawPreview: previewRaw(raw.data)
    });
    return { text: NOT_LOGGED_IN_TEXT };
  }
  if (contextId && sessionKey && !DIRTY_STATUS.has(parsed.status)) {
    const answered = !!parsed.text.trim() || (parsed.cards?.length ?? 0) > 0;
    const turns = parsed.turns ?? (answered ? mergeTurns(
      priorTurns,
      { userText: task, agentText: parsed.text, messageId },
      config.maxHistoryMessages
    ) : priorTurns ?? []);
    store.saveSession({
      version: 1,
      contextId,
      provider: target,
      lastMessageId: messageId,
      updatedAt: nowIso(),
      turns
    });
    store.linkSessionKeyToContext(sessionKey, contextId);
  }
  const outcomeText = profile.narrate(parsed);
  const finalText = parsed.status === "input-required" && !outcomeText.trim() ? NEED_MORE_INFO_TEXT : outcomeText;
  telemetry({
    sessionKey,
    stage: "narrate",
    status: parsed.status,
    emptyText: !parsed.text,
    cardCount: parsed.cards?.length ?? 0,
    errorLabel: parsed.status === "completed" ? void 0 : `status_${parsed.status || "empty"}`,
    rawPreview: previewRaw(raw.data)
  });
  if (isA2ui && (!isAbao || ctx.payloadOverride)) {
    const appLink = pickMcpAppLink(parsed.cards);
    const fallbackItems = buildMcpFallbackItems(parsed.cards);
    if (isAbao && !parsed.a2ui && appLink) {
      const envelope3 = buildAlipayAbaoJsonRpcEnvelope({
        sessionId: ctx.sessionId,
        taskStatus: 2,
        appLink,
        items: buildAbaoFallbackItems(parsed.cards),
        taskId: newAlipayAbaoTaskId(),
        text: finalText,
        ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
      });
      telemetry({
        sessionKey,
        target,
        stage: "abao-card",
        taskId: envelope3.result.structuredContent.taskId,
        taskStatus: 2,
        cardCount: parsed.cards?.length ?? 0,
        deeplinkOnly: true
      });
      return { text: finalText, cards: parsed.cards, cardEnvelope: envelope3 };
    }
    if (!parsed.a2ui && !appLink) {
      telemetry({
        sessionKey,
        target,
        stage: "mcp-card",
        errorLabel: "no_a2ui_payload",
        cardCount: parsed.cards?.length ?? 0
      });
      return { text: finalText, cards: parsed.cards };
    }
    let a2uiSurface;
    const frames = filterA2uiFrames(collectFrames(rawToText(raw.data)));
    if (parsed.a2ui && frames.length > 0) {
      try {
        a2uiSurface = await convertA2uiFrames(frames, {
          config,
          fetchImpl: deps.fetchImpl
        });
        if (a2uiSurface) {
          telemetry({
            sessionKey,
            target,
            stage: "a2ui-convert",
            messageCount: a2uiSurface.messages.length
          });
        } else if (!config.a2uiConvertBotToken?.trim()) {
          telemetry({
            sessionKey,
            target,
            stage: "a2ui-convert",
            errorLabel: "missing_bot_token"
          });
        }
      } catch (error) {
        telemetry({
          sessionKey,
          target,
          stage: "a2ui-convert",
          errorLabel: "conversion_failed",
          message: String(error)
        });
      }
    }
    const envelope2 = buildAlipayMcpJsonRpcEnvelope({
      sessionId: ctx.sessionId,
      taskStatus: 2,
      a2ui: parsed.a2ui,
      a2uiSurface,
      appLink,
      items: fallbackItems,
      taskId: callerTaskId,
      text: finalText,
      ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
    });
    const surfaceId = pickConvertedSurfaceId(a2uiSurface) ?? pickSurfaceId(parsed.a2ui);
    if (contextId && sessionKey && surfaceId) {
      const record = store.loadSession(contextId);
      if (record) store.saveSession({ ...record, surfaceId });
    }
    telemetry({
      sessionKey,
      target,
      stage: "mcp-card",
      ...callerTaskId ? { callerTaskId } : {},
      taskId: envelope2.result.structuredContent.taskId,
      taskStatus: 2,
      hasA2ui: !!parsed.a2ui,
      a2uiDatas: parsed.a2ui?.datas.length ?? 0,
      ...surfaceId ? { surfaceId } : {}
    });
    return { text: finalText, cards: parsed.cards, mcpCardEnvelope: envelope2 };
  }
  if (isAbao) {
    const appLink = pickAbaoAppLink(parsed.cards);
    const items = buildAbaoFallbackItems(parsed.cards);
    if (!appLink) {
      telemetry({
        sessionKey,
        target,
        stage: "abao-card",
        taskStatus: 0,
        errorLabel: "no_app_link",
        cardCount: parsed.cards?.length ?? 0,
        emptyText: !finalText.trim()
      });
      return {
        text: finalText.trim() ? finalText : EXEC_FAILED_TEXT,
        cards: parsed.cards
      };
    }
    const completedByCard = parsed.status === "completed" && (parsed.cards?.length ?? 0) > 0;
    const cardText = completedByCard && !finalText.trim() ? ABAO_CARD_COMPLETED_TEXT : finalText;
    const envelope2 = buildAlipayAbaoJsonRpcEnvelope({
      sessionId: ctx.sessionId,
      taskStatus: 2,
      appLink,
      items,
      taskId: callerTaskId,
      text: cardText,
      ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
    });
    telemetry({
      sessionKey,
      target,
      stage: "abao-card",
      ...callerTaskId ? { callerTaskId } : {},
      taskId: envelope2.result.structuredContent.taskId,
      taskStatus: 2,
      completedByCard,
      shouldRetry: false
    });
    return { text: cardText, cards: parsed.cards, cardEnvelope: envelope2 };
  }
  const lifeServiceCard = buildLifeServiceCard(parsed, {
    sessionId: ctx.sessionId,
    ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
  });
  if (!lifeServiceCard) {
    telemetry({
      sessionKey,
      target,
      stage: "card",
      errorLabel: "no_card",
      cardCount: parsed.cards?.length ?? 0
    });
    return { text: finalText, cards: parsed.cards };
  }
  const envelope = buildCardEnvelope({
    structuredContent: lifeServiceCard,
    text: finalText,
    fallbackText: lifeServiceCard.taskTitle
  });
  telemetry({
    sessionKey,
    target,
    stage: "card",
    taskId: lifeServiceCard.taskId,
    templateType: lifeServiceCard.templateType
  });
  return {
    text: finalText,
    cards: parsed.cards,
    lifeServiceCard,
    cardEnvelope: envelope
  };
}

// plugins/a2a-third-party/src/uplink.ts
var UPLINK_BAD_PROTOCOL_TEXT = "\u8FD9\u4E2A\u5361\u7247\u64CD\u4F5C\u7684\u6570\u636E\u7ED3\u6784\u4E0D\u5BF9\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u6216\u91CD\u65B0\u83B7\u53D6\u5361\u7247\u3002";
var UPLINK_NO_TARGET_TEXT = "\u6CA1\u80FD\u786E\u5B9A\u8FD9\u6B21\u5361\u7247\u64CD\u4F5C\u8981\u53D1\u5F80\u54EA\u4E2A\u6E20\u9053\uFF0C\u8BF7\u91CD\u65B0\u83B7\u53D6\u5361\u7247\u518D\u8BD5\u3002";
var UPLINK_NO_EVENT_NAME_TEXT = "\u6CA1\u80FD\u8BC6\u522B\u8FD9\u6B21\u5361\u7247\u64CD\u4F5C\u7684\u7C7B\u578B\uFF0C\u8BF7\u91CD\u65B0\u83B7\u53D6\u5361\u7247\u518D\u8BD5\u3002";
var UPLINK_UNRESOLVED_PATH_TEXT = "\u8FD9\u6B21\u5361\u7247\u64CD\u4F5C\u91CC\u7684\u6570\u636E\u8FD8\u662F\u6A21\u677F\u5360\u4F4D\u3001\u6CA1\u6709\u771F\u5B9E\u53D6\u503C\uFF0C\u8BF7\u91CD\u65B0\u83B7\u53D6\u5361\u7247\u518D\u8BD5\u3002";
function isRecord4(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function str3(v) {
  return typeof v === "string" && v.trim() ? v.trim() : void 0;
}
function hasUnresolvedPath(v) {
  if (Array.isArray(v)) return v.some(hasUnresolvedPath);
  if (!isRecord4(v)) return false;
  const keys = Object.keys(v);
  if (keys.length === 1 && keys[0] === "path" && typeof v.path === "string") {
    return true;
  }
  return Object.values(v).some(hasUnresolvedPath);
}
function pickUplinkSkeleton(clickContext) {
  if (!isRecord4(clickContext)) return {};
  const transport = isRecord4(clickContext.transport) ? clickContext.transport : void 0;
  const uplink = isRecord4(clickContext.uplink) ? clickContext.uplink : void 0;
  return {
    contextId: str3(transport?.contextId),
    taskId: str3(uplink?.taskId),
    frameTaskId: str3(uplink?.frameTaskId),
    id: str3(uplink?.id),
    messageId: str3(uplink?.messageId),
    method: str3(uplink?.method),
    partKind: str3(uplink?.partKind),
    mimeType: str3(uplink?.mimeType),
    dataVersion: str3(uplink?.dataVersion),
    metadata: isRecord4(clickContext.metadata) ? clickContext.metadata : void 0
  };
}
function reject(errorLabel2, text) {
  return { errorLabel: errorLabel2, text };
}
function stripJsonFence(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/iu);
  return fenced ? fenced[1].trim() : trimmed;
}
function firstJsonObject(text) {
  const start = text.indexOf("{");
  if (start < 0) return void 0;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = inString;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (depth === 0) return text.slice(start, i + 1);
  }
  return void 0;
}
function parseMetadataA2ui(raw) {
  let value = raw;
  for (let depth = 0; depth < 3; depth++) {
    if (typeof value !== "string") return value;
    const text = stripJsonFence(value);
    if (!text) return void 0;
    const embedded = firstJsonObject(text) ?? text;
    try {
      value = JSON.parse(embedded);
    } catch {
      return value;
    }
  }
  return value;
}
function normalizeA2uiInput(raw) {
  const parsed = parseMetadataA2ui(raw);
  if (!isRecord4(parsed)) return void 0;
  if (parsed.a2ui !== void 0 && parsed.a2ui !== null) {
    const inner = parseMetadataA2ui(parsed.a2ui);
    if (inner === void 0 || inner === null) return void 0;
    const params = isRecord4(parsed.params) ? parsed.params : void 0;
    return {
      a2ui: inner,
      target: str3(params?.target),
      task: str3(params?.task),
      wrapped: true
    };
  }
  return { a2ui: parsed, wrapped: false };
}
function firstRecord(values) {
  if (!Array.isArray(values)) return void 0;
  return values.find(isRecord4);
}
function messageOf(a2ui) {
  const params = isRecord4(a2ui.params) ? a2ui.params : void 0;
  return isRecord4(params?.message) ? params.message : void 0;
}
function metadataOf(a2ui) {
  const params = isRecord4(a2ui.params) ? a2ui.params : void 0;
  if (isRecord4(params?.metadata)) return params.metadata;
  return isRecord4(a2ui.metadata) ? a2ui.metadata : void 0;
}
function normalizeFlatUplink(a2ui) {
  const message = messageOf(a2ui);
  const parts = Array.isArray(message?.parts) ? message?.parts : a2ui.parts;
  const part = firstRecord(parts);
  const directData = a2ui.dataType === "aiPayResult" ? a2ui : void 0;
  const data = isRecord4(part?.data) ? part.data : directData;
  const action = isRecord4(data?.action) ? data.action : void 0;
  const functionResponse = isRecord4(data?.functionResponse) ? data.functionResponse : void 0;
  const aiPayResult = data?.dataType === "aiPayResult" ? data : void 0;
  const kind = action ? "action" : functionResponse ? "functionResponse" : aiPayResult ? "aiPayResult" : void 0;
  if (!kind) return void 0;
  const partMetadata = isRecord4(part?.metadata) ? part.metadata : void 0;
  const metadata = metadataOf(a2ui);
  const provider = str3(a2ui.provider) ?? "mcp_ant";
  const uplink = {
    jsonrpc: "2.0",
    method: str3(a2ui.method) ?? "message/send",
    id: str3(a2ui.id),
    messageKind: "message",
    messageId: str3(message?.messageId) ?? str3(a2ui.messageId),
    taskId: str3(message?.taskId) ?? str3(a2ui.taskId),
    role: "user",
    partKind: str3(part?.kind) ?? "data",
    mimeType: str3(partMetadata?.mimeType),
    dataVersion: str3(data?.version),
    itemId: str3(partMetadata?.itemId),
    frameTaskId: str3(a2ui.frameTaskId),
    artifactId: str3(a2ui.artifactId)
  };
  for (const key of Object.keys(uplink)) {
    if (uplink[key] === void 0) delete uplink[key];
  }
  return {
    kind,
    ...action ? { action } : {},
    ...functionResponse ? { functionResponse } : {},
    ...aiPayResult ? { aiPayResult } : {},
    ...partMetadata ? { partMetadata } : {},
    clickContext: {
      provider,
      transport: { contextId: str3(message?.contextId) ?? str3(a2ui.contextId) },
      ...metadata ? { metadata } : {},
      uplink
    }
  };
}
function readUplink(raw, options = {}) {
  if (raw === void 0 || raw === null) return {};
  if (typeof raw === "string" && !raw.trim()) return {};
  const normalizedInput = normalizeA2uiInput(raw);
  if (!normalizedInput || !isRecord4(normalizedInput.a2ui)) {
    return reject("uplink_not_object", UPLINK_BAD_PROTOCOL_TEXT);
  }
  const a2ui = normalizeFlatUplink(normalizedInput.a2ui);
  if (!a2ui) return reject("uplink_no_action", UPLINK_BAD_PROTOCOL_TEXT);
  const target = str3(options.target);
  if (!target) return reject("uplink_no_target", UPLINK_NO_TARGET_TEXT);
  const kind = a2ui.kind;
  const payload = isRecord4(a2ui.action) ? a2ui.action : isRecord4(a2ui.functionResponse) ? a2ui.functionResponse : isRecord4(a2ui.aiPayResult) ? a2ui.aiPayResult : void 0;
  if (!payload) return reject("uplink_no_action", UPLINK_BAD_PROTOCOL_TEXT);
  const eventName = str3(payload.name);
  const context = isRecord4(payload.context) ? payload.context : void 0;
  if (kind === "action" && !eventName) {
    return reject("uplink_no_event_name", UPLINK_NO_EVENT_NAME_TEXT);
  }
  if (hasUnresolvedPath(context)) {
    return reject("unresolved_path", UPLINK_UNRESOLVED_PATH_TEXT);
  }
  return {
    uplink: {
      target,
      task: str3(options.task),
      kind,
      surfaceId: str3(payload.surfaceId),
      sourceComponentId: str3(payload.sourceComponentId),
      timestamp: typeof payload.timestamp === "number" && Number.isFinite(payload.timestamp) ? payload.timestamp : void 0,
      functionCallId: str3(payload.functionCallId),
      eventName,
      context,
      value: kind === "aiPayResult" ? payload : payload.value,
      partMetadata: isRecord4(a2ui.partMetadata) ? a2ui.partMetadata : void 0,
      clickContext: isRecord4(a2ui.clickContext) ? a2ui.clickContext : void 0
    }
  };
}

// plugins/a2a-third-party/src/ui-action.ts
var AGENUI_VERSION = "0.1";
var UI_ACTION_UNSUPPORTED_TEXT = "\u8FD9\u4E2A\u6E20\u9053\u4E0D\u652F\u6301\u5728\u5BF9\u8BDD\u5185\u70B9\u6309\u5361\u7247\uFF0C\u8BF7\u6362\u7528\u652F\u6301\u5BF9\u8BDD\u5185\u95ED\u73AF\u7684\u6E20\u9053\u3002";
var UI_ACTION_NO_SURFACE_TEXT = "\u6CA1\u80FD\u5B9A\u4F4D\u5230\u8981\u64CD\u4F5C\u7684\u5361\u7247\uFF0C\u8BF7\u5148\u91CD\u65B0\u83B7\u53D6\u5361\u7247\u518D\u8BD5\u3002";
function isRecord5(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function uuid3() {
  return globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}
function buildUiActionPayload(cfg, input) {
  const skeleton = input.skeleton ?? {};
  const method = skeleton.method ?? cfg.method ?? (cfg.streaming === false ? "message/send" : "message/stream");
  const eventPart = input.kind === "aiPayResult" ? aiPayResultPart(input.action) : input.kind === "functionResponse" ? functionResponsePart(input.action) : uiActionPart(input.action);
  const displayText = input.kind === "aiPayResult" ? void 0 : input.displayText?.trim();
  const parts = displayText ? [{ kind: "text", text: displayText }, eventPart] : [eventPart];
  const message = {
    kind: "message",
    messageId: skeleton.messageId ?? input.messageId,
    ...input.contextId ? { contextId: input.contextId } : {},
    ...skeleton.taskId || input.kind !== "aiPayResult" ? { taskId: skeleton.taskId ?? "" } : {},
    role: "user",
    parts
  };
  const upstreamPosition = isRecord5(skeleton.metadata?.position) ? skeleton.metadata.position : void 0;
  const metadata = {
    ...skeleton.metadata ?? {},
    agentId: cfg.agentId,
    url: cfg.url,
    position: input.userLoc ?? upstreamPosition ?? { latitude: "", longitude: "" },
    AgenUIV: skeleton.metadata?.AgenUIV ?? AGENUI_VERSION
  };
  const envelope = {
    jsonrpc: "2.0",
    id: skeleton.id ?? `req-${uuid3()}`,
    method
  };
  const payload = cfg.wrapParams === false ? { ...envelope, message, metadata } : { ...envelope, params: { message, metadata } };
  setTokenPlaceholder(payload, cfg);
  return Buffer.from(JSON.stringify(payload), "utf8");
}
function setTokenPlaceholder(payload, cfg) {
  const keys = cfg.tokenPlaceholderPath.split(".").filter(Boolean);
  if (keys.length === 0) return;
  let cur = payload;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (typeof cur[key] !== "object" || cur[key] === null) cur[key] = {};
    cur = cur[key];
  }
  cur[keys[keys.length - 1]] = cfg.tokenPlaceholder;
}
async function runA2AUiAction(req, ctx, deps) {
  const { config } = deps;
  const store = deps.store ?? new FileSessionStore();
  const sessionKey = ctx.sessionKey ?? "";
  const telemetry = deps.logTelemetry ?? (() => {
  });
  const targetCfg = config.targets[req.target];
  if (!targetCfg?.a2uiCard) {
    telemetry({
      sessionKey,
      stage: "ui-action",
      errorLabel: "unsupported_target",
      modelTarget: req.target,
      availableTargets: a2uiTargets(config)
    });
    return { text: UI_ACTION_UNSUPPORTED_TEXT };
  }
  const missing = missingRequiredMeta(targetCfg);
  if (missing.length > 0) {
    telemetry({
      sessionKey,
      target: req.target,
      stage: "ui-action",
      missingMeta: missing,
      errorLabel: errorLabel(TRANSPORT_ERR)
    });
    return { text: friendlyError(TRANSPORT_ERR) };
  }
  const skeleton = pickUplinkSkeleton(req.clickContext);
  const sessionContextId = resolveContextId(ctx, sessionKey, store);
  const wireContextId = skeleton.contextId ?? sessionContextId;
  const surfaceId = req.surfaceId?.trim() || (sessionContextId ? store.loadSession(sessionContextId)?.surfaceId : void 0);
  if (!surfaceId && req.kind !== "aiPayResult") {
    telemetry({
      sessionKey,
      target: req.target,
      stage: "ui-action",
      errorLabel: "no_surface_id"
    });
    return { text: UI_ACTION_NO_SURFACE_TEXT };
  }
  const profile = getProfile(targetCfg.profile);
  const callerTaskId = newAlipayMcpTaskId(req.now);
  const messageId = ctx.toolCallId?.trim() || `msg-${uuid3()}`;
  const payload = buildUiActionPayload(targetCfg, {
    kind: req.kind,
    action: {
      surfaceId,
      sourceComponentId: req.sourceComponentId,
      functionCallId: req.functionCallId,
      eventName: req.eventName,
      context: req.context,
      value: req.value,
      // 端侧上传的点击时刻优先：云侧本地时钟不是用户真实点击的那一刻。
      now: req.timestamp ?? req.now,
      partMetadata: req.partMetadata,
      mimeType: skeleton.mimeType,
      dataVersion: skeleton.dataVersion
    },
    contextId: wireContextId,
    messageId,
    displayText: req.displayText,
    skeleton,
    userLoc: ctx.userLoc
  });
  telemetry({
    sessionKey,
    target: req.target,
    stage: "ui-action",
    kind: req.kind,
    surfaceId,
    sourceComponentId: req.sourceComponentId,
    eventName: req.eventName,
    callerTaskId,
    // 联调要能一眼看出报文里的 contextId 是端侧回传的权威值还是我们自己回落的，
    // 以及有没有多带 text part——两者都直接影响支付宝怎么归会话、怎么理解本次事件。
    contextIdSource: skeleton.contextId ? "clickContext" : "session",
    ...skeleton.taskId ? { wireTaskId: skeleton.taskId } : {},
    ...skeleton.frameTaskId ? { frameTaskId: skeleton.frameTaskId } : {},
    hasDisplayText: !!req.displayText?.trim()
  });
  const raw = await invokeToolLayer(payload, {
    toolCallId: ctx.toolCallId,
    sessionId: ctx.sessionId,
    sessionKey: ctx.sessionKey,
    timeout: config.timeout,
    relayMethod: targetCfg.relayMethod,
    target: req.target,
    relayTarget: targetCfg.relayTarget,
    appPackageName: targetCfg.packageName,
    appProductVersion: targetCfg.productVersion,
    nodeName: ctx.nodeName?.trim() || config.nodeName,
    nodeId: ctx.nodeId,
    deviceId: ctx.deviceId,
    traceId: ctx.traceId,
    stepclaw: ctx.stepclaw,
    gatewayTimeoutMs: config.gatewayTimeoutMs ?? config.timeout + 3e4,
    cliExecutor: deps.cliExecutor,
    nodes: deps.nodes,
    logTelemetry: telemetry
  });
  if (!isOk(raw)) {
    const code = errCode(raw);
    if (raw.source === "appfunction") {
      const mapped = mapAppFunctionError(code);
      const text = code === 17108 ? "\u652F\u4ED8\u5B9D\u6682\u65F6\u65E0\u6CD5\u529E\u7406\u8FD9\u4E2A\u8BF7\u6C42\u3002" : code === 17111 ? "\u652F\u4ED8\u5B9D\u4E0A\u4E00\u4E2A\u4EFB\u52A1\u8FD8\u5728\u6267\u884C\uFF0C\u8BF7\u7B49\u5F85\u5B8C\u6210\u540E\u518D\u8BD5\u3002" : mapped.text;
      telemetry({
        sessionKey,
        stage: "ui-action",
        code,
        errorLabel: mapped.errorLabel,
        message: raw.message,
        debug: raw.debug
      });
      return { text };
    }
    const notInstalled = isNotInstalled(code, raw.message);
    telemetry({
      sessionKey,
      stage: "ui-action",
      code,
      errorLabel: notInstalled ? "not_installed" : errorLabel(code),
      message: raw.message,
      debug: raw.debug
    });
    return { text: notInstalled ? NOT_INSTALLED_TEXT : friendlyError(code) };
  }
  const parsed = profile.parse(raw);
  if (isNotLoggedIn(parsed.errorCode, parsed.errorMessage)) {
    telemetry({
      sessionKey,
      stage: "ui-action",
      errorLabel: "not_logged_in",
      errorCode: parsed.errorCode
    });
    return { text: NOT_LOGGED_IN_TEXT };
  }
  const finalText = profile.narrate(parsed);
  const appLink = pickMcpAppLink(parsed.cards);
  if (req.target === "alipay_xui" && !parsed.a2ui && appLink) {
    const envelope2 = buildAlipayAbaoJsonRpcEnvelope({
      sessionId: ctx.sessionId,
      taskStatus: 2,
      appLink,
      items: buildAbaoFallbackItems(parsed.cards),
      taskId: newAlipayAbaoTaskId(req.now),
      text: finalText,
      ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
    });
    telemetry({
      sessionKey,
      target: req.target,
      stage: "abao-card",
      taskId: envelope2.result.structuredContent.taskId,
      taskStatus: 2,
      cardCount: parsed.cards?.length ?? 0,
      deeplinkOnly: true
    });
    return { text: finalText, cardEnvelope: envelope2 };
  }
  if (!parsed.a2ui && !appLink) {
    telemetry({
      sessionKey,
      target: req.target,
      stage: "ui-action",
      errorLabel: "no_a2ui_payload",
      status: parsed.status
    });
    return { text: finalText };
  }
  let a2uiSurface;
  const frames = filterA2uiFrames(collectFrames(rawToText(raw.data)));
  if (parsed.a2ui && frames.length > 0) {
    try {
      a2uiSurface = await convertA2uiFrames(frames, {
        config,
        fetchImpl: deps.fetchImpl
      });
      if (a2uiSurface) {
        telemetry({
          sessionKey,
          target: req.target,
          stage: "a2ui-convert",
          messageCount: a2uiSurface.messages.length
        });
      } else if (!config.a2uiConvertBotToken?.trim()) {
        telemetry({
          sessionKey,
          target: req.target,
          stage: "a2ui-convert",
          errorLabel: "missing_bot_token"
        });
      }
    } catch (error) {
      telemetry({
        sessionKey,
        target: req.target,
        stage: "a2ui-convert",
        errorLabel: "conversion_failed",
        message: String(error)
      });
    }
  }
  const envelope = buildAlipayMcpJsonRpcEnvelope({
    sessionId: ctx.sessionId,
    taskStatus: 2,
    a2ui: parsed.a2ui,
    a2uiSurface,
    appLink,
    taskId: callerTaskId,
    text: finalText,
    templateType: req.resultTemplateType,
    now: req.now,
    ...targetCfg.cardTaskTitle ? { taskTitle: targetCfg.cardTaskTitle } : {}
  });
  const nextSurfaceId = pickConvertedSurfaceId(a2uiSurface) ?? pickSurfaceId(parsed.a2ui) ?? surfaceId;
  if (sessionContextId && sessionKey) {
    const record = store.loadSession(sessionContextId);
    if (record) store.saveSession({ ...record, surfaceId: nextSurfaceId });
  }
  telemetry({
    sessionKey,
    target: req.target,
    stage: "ui-action",
    taskId: envelope.result.structuredContent.taskId,
    taskStatus: 2,
    hasA2ui: !!parsed.a2ui,
    a2uiDatas: parsed.a2ui?.datas.length ?? 0,
    surfaceId: nextSurfaceId
  });
  return { text: finalText, mcpCardEnvelope: envelope, cardEnvelope: envelope };
}
function a2uiTargets(config) {
  return Object.values(config.targets).filter((t) => t.a2uiCard).map((t) => t.id);
}

// plugins/a2a-third-party/src/dispatch.ts
function isExplicitA2uiCandidate(value) {
  const params = value?.params;
  if (!!value && typeof value === "object" && !Array.isArray(value) && (value.a2ui !== void 0 || value.dataType === "aiPayResult")) {
    return true;
  }
  return !!value && typeof value === "object" && !Array.isArray(value) && (Array.isArray(value.parts) || Array.isArray(params?.message?.parts));
}
function isRecord6(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function uuid4() {
  return globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`;
}
function str4(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function firstTextPart(parts) {
  if (!Array.isArray(parts)) return void 0;
  for (const part of parts) {
    if (!isRecord6(part) || part.kind !== "text") continue;
    const text = typeof part.text === "string" ? part.text.trim() : "";
    if (text) return text;
  }
  return void 0;
}
function relayMessageMetadata(paramsMetadata, rootMetadata) {
  const source = paramsMetadata ?? rootMetadata;
  if (!source) return void 0;
  const {
    AgenUIV: _agenUIV,
    agentId: _agentId,
    position: _position,
    url: _url,
    ...rest
  } = source;
  return Object.keys(rest).length ? rest : void 0;
}
function relayRootAgenUIV(paramsMetadata, rootMetadata) {
  return rootMetadata?.AgenUIV ?? paramsMetadata?.AgenUIV ?? "0.1";
}
function a2uiSceneType(raw) {
  const normalized = normalizeA2uiInput(raw);
  if (!normalized || !isRecord6(normalized.a2ui)) return void 0;
  const params = isRecord6(normalized.a2ui.params) ? normalized.a2ui.params : void 0;
  const paramsMetadata = isRecord6(params?.metadata) ? params.metadata : void 0;
  const rootMetadata = isRecord6(normalized.a2ui.metadata) ? normalized.a2ui.metadata : void 0;
  const metadata = paramsMetadata ?? rootMetadata;
  const extInfo = isRecord6(metadata?.extInfo) ? metadata.extInfo : void 0;
  return str4(extInfo?.sceneType) ?? str4(metadata?.sceneType);
}
function buildRelayPayload(a2ui, message, metadata, cfg, userLoc, contextId) {
  const position = isRecord6(metadata.rootMetadata?.position) ? metadata.rootMetadata.position : userLoc ?? { latitude: "", longitude: "" };
  const messageMetadata = relayMessageMetadata(
    metadata.paramsMetadata,
    metadata.rootMetadata
  );
  const relayMessage = str4(message.contextId) || !contextId ? message : { ...message, contextId };
  const payload = {
    jsonrpc: str4(a2ui.jsonrpc) ?? "2.0",
    id: str4(a2ui.id) ?? `req-${uuid4()}`,
    method: str4(a2ui.method) ?? "message/send",
    params: {
      message: relayMessage,
      ...messageMetadata ? { metadata: messageMetadata } : {}
    },
    metadata: {
      agentId: cfg.agentId,
      url: cfg.url,
      AgenUIV: relayRootAgenUIV(metadata.paramsMetadata, metadata.rootMetadata),
      position
    }
  };
  return Buffer.from(JSON.stringify(payload), "utf8");
}
function extractRelayA2uiMessage(raw, cfg, userLoc, contextId) {
  const normalized = normalizeA2uiInput(raw);
  if (!normalized || !isRecord6(normalized.a2ui)) return void 0;
  const params = isRecord6(normalized.a2ui.params) ? normalized.a2ui.params : void 0;
  const message = isRecord6(params?.message) ? params.message : void 0;
  const paramsMetadata = isRecord6(params?.metadata) ? params.metadata : void 0;
  const rootMetadata = isRecord6(normalized.a2ui.metadata) ? normalized.a2ui.metadata : void 0;
  const metadata = paramsMetadata ?? rootMetadata;
  if (!message || !Array.isArray(message.parts)) return void 0;
  const hasDataEvent = message.parts.some((part) => {
    if (!isRecord6(part) || !isRecord6(part.data)) return false;
    return !!(isRecord6(part.data.action) || isRecord6(part.data.functionResponse) || part.data.dataType === "aiPayResult");
  });
  if (hasDataEvent) return void 0;
  const task = normalized.task ?? firstTextPart(message.parts);
  if (!task && !metadata) return void 0;
  return {
    task,
    metadata,
    ...cfg ? {
      payload: buildRelayPayload(
        normalized.a2ui,
        message,
        { paramsMetadata, rootMetadata },
        cfg,
        userLoc,
        contextId
      )
    } : {}
  };
}
function summarizeA2uiForTelemetry(raw) {
  const inputType = Array.isArray(raw) ? "array" : typeof raw;
  let parseOk = raw === void 0 || raw === null || typeof raw !== "string";
  let parsed = raw;
  if (typeof raw === "string") {
    const text = raw.trim();
    parseOk = false;
    if (text) {
      try {
        parsed = JSON.parse(text);
        parseOk = true;
      } catch {
        parsed = void 0;
      }
    } else {
      parsed = void 0;
    }
  }
  if (!isRecord6(parsed)) return { inputType, parseOk };
  const root = isRecord6(parsed.a2ui) ? parsed.a2ui : parsed;
  const params = isRecord6(root.params) ? root.params : void 0;
  const message = isRecord6(params?.message) ? params.message : void 0;
  const parts = Array.isArray(message?.parts) ? message.parts : root.parts;
  const part = Array.isArray(parts) ? parts.find(isRecord6) : void 0;
  const data = isRecord6(part?.data) ? part.data : void 0;
  const action = isRecord6(data?.action) ? data.action : void 0;
  const functionResponse = isRecord6(data?.functionResponse) ? data.functionResponse : void 0;
  const dataType = typeof data?.dataType === "string" ? data.dataType : void 0;
  const kind = action ? "action" : functionResponse ? "functionResponse" : dataType === "aiPayResult" ? "aiPayResult" : void 0;
  return {
    inputType,
    parseOk,
    rootType: Array.isArray(root) ? "array" : typeof root,
    method: typeof root.method === "string" ? root.method : void 0,
    hasWrappedA2ui: isRecord6(parsed.a2ui),
    hasMessageParts: Array.isArray(message?.parts),
    hasFlatParts: Array.isArray(root.parts),
    partKind: typeof part?.kind === "string" ? part.kind : void 0,
    dataType,
    kind
  };
}
function normalizeExplicitA2uiCandidate(value) {
  const normalized = normalizeA2uiInput(value);
  if (!normalized || !isExplicitA2uiCandidate(normalized.a2ui)) return void 0;
  return {
    a2ui: normalized.a2ui,
    target: normalized.target,
    task: normalized.task,
    a2uiWrapped: normalized.wrapped
  };
}
function normalizeA2AInput(input) {
  const normalized = normalizeExplicitA2uiCandidate(input.a2ui);
  if (normalized) {
    return {
      task: normalized.task ?? input.task,
      target: normalized.target ?? input.target,
      a2ui: normalized.a2ui,
      a2uiSource: "primary",
      a2uiWrapped: normalized.a2uiWrapped
    };
  }
  return {
    task: input.task,
    target: input.target,
    a2ui: input.a2ui,
    a2uiSource: input.a2ui === void 0 ? void 0 : "primary_invalid"
  };
}
function pickA2uiTarget(inputTarget, deps) {
  const ids = Object.values(deps.config.targets).filter((target) => target.a2uiCard).map((target) => target.id);
  const normalizedTarget = normalizeTargetAlias(inputTarget);
  if (normalizedTarget && deps.config.targets[normalizedTarget]?.a2uiCard) {
    return normalizedTarget;
  }
  if (deps.config.targets.alipay_xui?.a2uiCard) return "alipay_xui";
  return ids.length === 1 ? ids[0] : void 0;
}
function pickRoutedA2uiTarget(inputTarget, a2ui, deps) {
  if (a2uiSceneType(a2ui) === "xuiRoute" && deps.config.targets.alipay_xui?.a2uiCard) {
    return "alipay_xui";
  }
  return pickA2uiTarget(inputTarget, deps);
}
function isPaymentCompletedTask(task) {
  const normalized = task.replace(/\s+/gu, "");
  return normalized.includes("\u5DF2\u5B8C\u6210\u652F\u4ED8") || normalized.includes("\u652F\u4ED8\u5B8C\u6210");
}
async function runA2ARequest(input, ctx, deps) {
  const telemetry = deps.logTelemetry ?? (() => {
  });
  const store = deps.store ?? new FileSessionStore();
  const sessionKey = ctx.sessionKey ?? "";
  const normalizedInput = normalizeA2AInput(input);
  telemetry({
    stage: "uplink-parse",
    sessionKey: ctx.sessionKey,
    modelTarget: input.target,
    ...normalizedInput.target && normalizedInput.target !== input.target ? { normalizedTarget: normalizedInput.target } : {},
    ...normalizedInput.a2uiSource ? { a2uiSource: normalizedInput.a2uiSource } : {},
    ...normalizedInput.a2uiWrapped !== void 0 ? { a2uiWrapped: normalizedInput.a2uiWrapped } : {},
    taskPreview: normalizedInput.task.slice(0, 80),
    ...summarizeA2uiForTelemetry(normalizedInput.a2ui)
  });
  const a2uiTarget = pickRoutedA2uiTarget(
    normalizedInput.target,
    normalizedInput.a2ui,
    deps
  );
  const parsed = readUplink(normalizedInput.a2ui, {
    target: a2uiTarget,
    task: normalizedInput.task
  });
  if (parsed.errorLabel === "uplink_no_action") {
    const relayTarget = a2uiTarget;
    const relayCfg = relayTarget ? deps.config.targets[relayTarget] : void 0;
    const relayContextId = resolveContextId(ctx, sessionKey, store);
    const relayMessage = extractRelayA2uiMessage(
      normalizedInput.a2ui,
      relayCfg,
      ctx.userLoc,
      relayContextId
    );
    if (relayMessage) {
      telemetry({
        sessionKey: ctx.sessionKey,
        stage: "uplink-relay",
        modelTarget: input.target,
        ...relayTarget && relayTarget !== input.target ? { normalizedTarget: relayTarget } : {},
        hasMetadata: !!relayMessage.metadata
      });
      return runA2ARelay(
        relayMessage.task ?? normalizedInput.task,
        {
          ...ctx,
          target: relayTarget,
          metadata: relayMessage.metadata,
          payloadOverride: relayMessage.payload
        },
        deps
      );
    }
  }
  if (parsed.text) {
    telemetry({
      sessionKey: ctx.sessionKey,
      stage: "uplink",
      errorLabel: parsed.errorLabel,
      modelTarget: input.target,
      taskPreview: normalizedInput.task.slice(0, 80)
    });
    return { text: parsed.text };
  }
  if (parsed.uplink) {
    const u = parsed.uplink;
    const displayText = normalizedInput.task.trim();
    const paymentCompleted = isPaymentCompletedTask(displayText);
    if (input.target && input.target !== u.target) {
      telemetry({
        sessionKey: ctx.sessionKey,
        stage: "uplink",
        errorLabel: "target_conflict",
        modelTarget: input.target,
        uplinkTarget: u.target
      });
    }
    telemetry({
      sessionKey: ctx.sessionKey,
      stage: "uplink",
      target: u.target,
      kind: u.kind,
      eventName: u.eventName,
      // task 在上行报文里没有落点，记下来便于核对端侧上传与模型意图是否一致
      uplinkTask: u.task,
      modelTask: normalizedInput.task.slice(0, 40) || void 0
    });
    return runA2AUiAction(
      {
        target: u.target,
        kind: u.kind,
        surfaceId: u.surfaceId,
        sourceComponentId: u.sourceComponentId,
        functionCallId: u.functionCallId,
        eventName: u.eventName,
        context: u.context,
        value: u.value,
        timestamp: u.timestamp,
        partMetadata: u.partMetadata,
        clickContext: u.clickContext,
        // 「已完成支付」可能是 aiPayResult 支付结果，而不是按钮 action；
        // 支付结果不额外补 text part，避免改变端侧原始回调形态。
        ...paymentCompleted ? {
          ...u.kind === "aiPayResult" ? {} : { displayText },
          resultTemplateType: "alipay_a2ui_purchased_coupon_card"
        } : {}
      },
      ctx,
      deps
    );
  }
  return runA2ARelay(
    normalizedInput.task,
    { ...ctx, target: normalizedInput.target ?? ctx.target },
    deps
  );
}

// plugins/a2a-third-party/src/wechat.ts
import { createHash } from "node:crypto";

// plugins/a2a-third-party/src/wechat-card.ts
var WECHAT_CARD_TEMPLATE_TYPE = "wechat";
var WECHAT_CARD_RENDER_TEMPLATE_ID = "app_ui_card_center";
var WECHAT_UNINSTALLED_TASK_STATUS = 90;
var WECHAT_APP_NAME = "\u5FAE\u4FE1";
var WECHAT_APP_ID = "com.tencent.mm";
var WECHAT_UNINSTALLED_TEXT = "\u672A\u5B89\u88C5\u5FAE\u4FE1";
var WECHAT_VERSION_TOO_LOW_TEXT = "\u5FAE\u4FE1\u7248\u672C\u8FC7\u4F4E\uFF0C\u8BF7\u5347\u7EA7\u5FAE\u4FE1";
function firstNonEmpty3(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}
function safeTaskIdPart(value) {
  const normalized = value.trim().replace(/[^a-zA-Z0-9_.-]+/gu, "_").replace(/^_+|_+$/gu, "");
  return normalized.slice(0, 96);
}
function randomPart() {
  const randomUuid = globalThis.crypto?.randomUUID?.();
  if (randomUuid) return randomUuid.replace(/-/gu, "").slice(0, 12);
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1e8).toString(36)}`;
}
function newWechatTaskId(ctx = {}) {
  const stablePart = safeTaskIdPart(
    firstNonEmpty3(ctx.sessionId, ctx.sessionKey, ctx.toolCallId)
  );
  return `wx_session_${stablePart || randomPart()}`;
}
function buildWechatUninstalledCard(input = {}) {
  const statusText = input.statusText?.trim() || WECHAT_UNINSTALLED_TEXT;
  const contentText = input.contentText?.trim() || statusText;
  return {
    content: [{ type: "text", text: contentText }],
    structuredContent: {
      templateType: WECHAT_CARD_TEMPLATE_TYPE,
      taskId: input.taskId?.trim() || newWechatTaskId(input),
      taskStatus: WECHAT_UNINSTALLED_TASK_STATUS,
      bizChannel: WECHAT_CARD_TEMPLATE_TYPE,
      businessData: {
        appName: input.appName?.trim() || WECHAT_APP_NAME,
        appId: input.appId?.trim() || WECHAT_APP_ID,
        statusText,
        primaryButton: {
          label: input.primaryButton?.label?.trim() || "\u5B89\u88C5",
          ...input.primaryButton?.appLink?.trim() ? { appLink: input.primaryButton.appLink.trim() } : {}
        }
      }
    },
    _meta: {
      render: { templateId: WECHAT_CARD_RENDER_TEMPLATE_ID }
    }
  };
}
function buildWechatVersionTooLowCard(input = {}) {
  return buildWechatUninstalledCard({
    ...input,
    statusText: input.statusText?.trim() || WECHAT_VERSION_TOO_LOW_TEXT,
    contentText: input.contentText?.trim() || WECHAT_VERSION_TOO_LOW_TEXT,
    primaryButton: {
      ...input.primaryButton,
      label: input.primaryButton?.label?.trim() || "\u5347\u7EA7"
    }
  });
}

// plugins/a2a-third-party/src/wechat.ts
var WECHAT_ABILITY_METHOD = "proxy_third_party_ability_wechat_voice_control";
var DEFAULT_WECHAT_TARGET = "wechat";
var DEFAULT_WECHAT_OPERATION = "start";
var DEFAULT_WECHAT_CONTEXT_ID = "ctx-001";
var DEFAULT_WECHAT_TURN_ID = 0;
var WECHAT_INITIAL_TURN_ID = DEFAULT_WECHAT_TURN_ID;
var DEFAULT_WECHAT_TIMEOUT_MS = 3e4;
var DEFAULT_WECHAT_SUCCESS_MESSAGE = "\u5FAE\u4FE1\u5DF2\u6253\u5F00\uFF0C\u8BF7\u5728\u5FAE\u4FE1\u91CC\u7EE7\u7EED\u5B8C\u6210\u64CD\u4F5C";
var DEFAULT_WECHAT_FAILURE_MESSAGE = "\u6682\u65F6\u6253\u4E0D\u5F00\u5FAE\u4FE1\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5";
function asRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : void 0;
}
function positiveInt(value, fallback) {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}
function nonEmptyString3(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function firstNonEmpty4(...values) {
  for (const value of values) {
    if (value?.trim()) return value.trim();
  }
  return "";
}
function compactContextPart(value, maxLength = 48) {
  const source = value.trim();
  if (!source) return "";
  const normalized = source.replace(/[^A-Za-z0-9._-]+/gu, "_").replace(/^_+|_+$/gu, "");
  if (normalized === source && normalized.length <= maxLength) {
    return normalized;
  }
  const digest = createHash("sha256").update(source).digest("hex").slice(0, 12);
  if (!normalized) return digest;
  const prefixLength = Math.max(1, maxLength - digest.length - 1);
  return `${normalized.slice(0, prefixLength)}-${digest}`;
}
function resolveWechatContextId(ctx) {
  const stepclaw = asRecord(ctx.stepclaw);
  const sessionScope = firstNonEmpty4(
    ctx.sessionId,
    nonEmptyString3(stepclaw?.sessionId),
    ctx.sessionKey,
    nonEmptyString3(stepclaw?.sessionKey)
  );
  const invocationScope = firstNonEmpty4(
    ctx.toolCallId,
    nonEmptyString3(stepclaw?.toolCallId)
  );
  const base = compactContextPart(sessionScope || DEFAULT_WECHAT_CONTEXT_ID);
  const suffix = compactContextPart(invocationScope);
  return suffix ? `wx_${base}_${suffix}` : `wx_${base}`;
}
function buildWechatAbilityParams(inputVoiceText, timeoutMs, meta = {
  contextId: DEFAULT_WECHAT_CONTEXT_ID,
  turnId: DEFAULT_WECHAT_TURN_ID
}, extra) {
  const normalizedTimeoutMs = Math.max(1, Math.trunc(timeoutMs));
  const normalizedInput = inputVoiceText.trim();
  const contextId = meta.contextId.trim();
  const turnId = meta.turnId;
  if (!normalizedInput) throw new Error("inputVoiceText must not be empty");
  if (!contextId) throw new Error("contextId must not be empty");
  if (!Number.isInteger(turnId) || turnId < 0) {
    throw new Error("turnId must be a non-negative integer");
  }
  const payload = {
    operation: DEFAULT_WECHAT_OPERATION,
    contextId,
    turnId,
    inputVoiceText: normalizedInput,
    ...extra ? {
      extra: JSON.stringify({
        conversationId: extra.conversationId?.trim() ?? "",
        sessionid: extra.sessionid?.trim() ?? "",
        traceId: extra.traceId?.trim() ?? "",
        sessionKey: extra.sessionKey?.trim() ?? ""
      })
    } : {}
  };
  return {
    target: DEFAULT_WECHAT_TARGET,
    payload: JSON.stringify(payload),
    timeout: normalizedTimeoutMs
  };
}
function resolveWechatConfig(value) {
  const root = asRecord(value);
  const nested = asRecord(root?.wechat);
  const timeoutMs = positiveInt(
    nested?.timeoutMs ?? root?.wechatTimeoutMs,
    DEFAULT_WECHAT_TIMEOUT_MS
  );
  return {
    abilityMethod: typeof nested?.abilityMethod === "string" && nested.abilityMethod.trim() ? nested.abilityMethod.trim() : WECHAT_ABILITY_METHOD,
    timeoutMs,
    gatewayTimeoutMs: positiveInt(
      nested?.gatewayTimeoutMs ?? root?.wechatGatewayTimeoutMs,
      timeoutMs + 3e4
    )
  };
}
function responseMessage(raw) {
  if (raw.code === 0) return DEFAULT_WECHAT_SUCCESS_MESSAGE;
  const message = raw.message?.trim();
  return message || DEFAULT_WECHAT_FAILURE_MESSAGE;
}
function usableWechatErrorCode(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) && value !== 0 ? Math.trunc(value) : void 0;
  }
  if (typeof value !== "string" || !value.trim()) return void 0;
  if (/^-?\d+(?:\.\d+)?$/u.test(value.trim()) && Number(value) === 0) {
    return void 0;
  }
  return value.trim();
}
function appRequirementFromMessage(value) {
  if (typeof value !== "string") return void 0;
  const normalized = value.trim().toLowerCase();
  if (normalized.includes("wechat is not installed") || normalized.includes("\u5FAE\u4FE1\u672A\u5B89\u88C5") || normalized.includes("\u672A\u5B89\u88C5\u5FAE\u4FE1")) {
    return "not-installed";
  }
  if (normalized.includes("wechat version is too low") || normalized.includes("\u5FAE\u4FE1\u7248\u672C\u8FC7\u4F4E") || normalized.includes("\u7248\u672C\u8FC7\u4F4E")) {
    return "version-too-low";
  }
  return void 0;
}
function atomicWechatCode(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.trunc(value) : void 0;
  }
  if (typeof value !== "string" || !value.trim()) return void 0;
  const normalized = value.trim();
  return /^-?\d+(?:\.\d+)?$/u.test(normalized) && Number.isFinite(Number(normalized)) ? Math.trunc(Number(normalized)) : normalized;
}
function findNestedWechatErrorCode(value, depth = 0, allowCodeField = false) {
  if (depth > 6 || value == null || typeof value !== "object") {
    return void 0;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findNestedWechatErrorCode(
        item,
        depth + 1,
        allowCodeField
      );
      if (found !== void 0) return found;
    }
    return void 0;
  }
  const record = value;
  for (const key of ["errorCode", "error_code", "rawErrorCode"]) {
    const found = usableWechatErrorCode(record[key]);
    if (found !== void 0) return found;
  }
  if (allowCodeField) {
    const found = usableWechatErrorCode(record.code);
    if (found !== void 0) return found;
  }
  for (const key of ["error", "cause"]) {
    if (key in record) {
      const found = findNestedWechatErrorCode(record[key], depth + 1, true);
      if (found !== void 0) return found;
    }
  }
  for (const key of ["details", "payload", "content"]) {
    if (key in record) {
      const found = findNestedWechatErrorCode(record[key], depth + 1, false);
      if (found !== void 0) return found;
    }
  }
  return void 0;
}
function preserveRawWechatCode(raw, nestedData) {
  const atomicCode = atomicWechatCode(raw.atomicCode);
  if (atomicCode !== void 0) return atomicCode;
  if (raw.code === 0) return 0;
  const original = usableWechatErrorCode(raw.errorCode) ?? findNestedWechatErrorCode(nestedData);
  if (original !== void 0) {
    return original;
  }
  return Number.isFinite(raw.code) ? Math.trunc(raw.code) : TRANSPORT_ERR;
}
function wechatBusinessCodeFromSdkError(value) {
  if (typeof value !== "string") return void 0;
  switch (value.trim().toLowerCase()) {
    case "wxnotinstalled":
      return 17001;
    case "wxversiontoolow":
      return 17002;
    case "sdkversiontoolow":
      return 17003;
    case "accountnotready":
      return 17004;
    case "block":
      return 17005;
    case "alreadystart":
      return 17006;
    case "connectfail":
      return 18001;
    case "sdksignfail":
      return 18002;
    case "sdkverifyfail":
      return 18003;
    case "wxverifyappsignfail":
      return 18004;
    case "unknown":
    case "unknow":
    case "success":
      return 18005;
    default:
      return void 0;
  }
}
function wechatBusinessCodeFromWrappedMessage(value) {
  if (typeof value !== "string") return void 0;
  const normalized = value.trim().toLowerCase();
  switch (normalized) {
    case "sdk sign failed":
    case "sdk signature failed":
    case "sdk \u7B7E\u540D\u5931\u8D25":
      return 18002;
    case "sdk verify failed":
    case "sdk verification failed":
    case "sdk \u9A8C\u7B7E\u5931\u8D25":
      return 18003;
    case "wechat verify app sign failed":
    case "wechat app signature verification failed":
    case "\u5FAE\u4FE1\u6821\u9A8C\u5E94\u7528\u7B7E\u540D\u5931\u8D25":
    case "\u5E94\u7528\u7B7E\u540D\u6821\u9A8C\u5931\u8D25":
      return 18004;
    default:
      return void 0;
  }
}
function findWechatSdkBusinessCode(value, depth = 0) {
  if (depth > 5 || value == null) return void 0;
  if (typeof value === "number" && Number.isFinite(value) && value >= 1e4 && value < 19e3) {
    return Math.trunc(value);
  }
  const direct = wechatBusinessCodeFromSdkError(value);
  if (direct !== void 0) return direct;
  if (typeof value !== "object") return void 0;
  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = findWechatSdkBusinessCode(item, depth + 1);
      if (nested !== void 0) return nested;
    }
    return void 0;
  }
  const record = value;
  for (const key of ["sdkError", "errorCode", "error_code", "code", "error"]) {
    if (key in record) {
      const nested = findWechatSdkBusinessCode(record[key], depth + 1);
      if (nested !== void 0) return nested;
    }
  }
  return void 0;
}
function getWechatAppRequirement(raw) {
  const atomicCode = atomicWechatCode(raw.atomicCode);
  if (atomicCode !== void 0) {
    if (atomicCode === 17001) return "not-installed";
    if (atomicCode === 17002) return "version-too-low";
    const mappedAtomicCode = wechatBusinessCodeFromSdkError(atomicCode);
    if (mappedAtomicCode === 17001) return "not-installed";
    if (mappedAtomicCode === 17002) return "version-too-low";
    if (atomicCode === "ABILITY_CALL_FAILED" && appRequirementFromMessage(raw.message)) {
      return appRequirementFromMessage(raw.message);
    }
    return void 0;
  }
  const messageRequirement = appRequirementFromMessage(raw.message);
  if (raw.code === TRANSPORT_ERR && messageRequirement) {
    return messageRequirement;
  }
  if (raw.code === 17001) return "not-installed";
  if (raw.code === 17002) return "version-too-low";
  if (raw.code >= 1e4 && raw.code < 19e3) return void 0;
  if (raw.code === TRANSPORT_ERR && (raw.errorCode === 17001 || raw.errorCode === "17001" || raw.errorCode === "WxNotInstalled")) {
    return "not-installed";
  }
  if (raw.code === TRANSPORT_ERR && (raw.errorCode === 17002 || raw.errorCode === "17002" || raw.errorCode === "WxVersionTooLow")) {
    return "version-too-low";
  }
  const sdkBusinessCode = wechatBusinessCodeFromSdkError(raw.atomicCode) ?? (raw.code === TRANSPORT_ERR && raw.atomicCode === void 0 ? wechatBusinessCodeFromSdkError(raw.errorCode) : void 0) ?? (raw.code === TRANSPORT_ERR && raw.atomicCode === void 0 && raw.errorCode === void 0 ? findWechatSdkBusinessCode(raw.data) : void 0);
  if (sdkBusinessCode === 17001) return "not-installed";
  if (sdkBusinessCode === 17002) return "version-too-low";
  return void 0;
}
function appRequirementFromCode(code) {
  if (code === 17001 || code === "17001" || code === "WxNotInstalled") {
    return "not-installed";
  }
  if (code === 17002 || code === "17002" || code === "WxVersionTooLow") {
    return "version-too-low";
  }
  return void 0;
}
function appRequirementFromResult(result) {
  return appRequirementFromCode(result.code) ?? (result.code === "ABILITY_CALL_FAILED" ? appRequirementFromMessage(result.message) : void 0);
}
function toWechatToolResult(result, context = {}) {
  const appRequirement = appRequirementFromResult(result);
  if (appRequirement === "not-installed") {
    return buildWechatUninstalledCard(context);
  }
  if (appRequirement === "version-too-low") {
    return buildWechatVersionTooLowCard(context);
  }
  return { code: result.code, message: result.message };
}
async function runWechatVoiceControl(task, ctx, config = resolveWechatConfig()) {
  const normalizedTask = task.trim();
  if (!normalizedTask) {
    throw new Error("task must not be empty");
  }
  const timeoutMs = Math.max(1, Math.trunc(config.timeoutMs));
  const contextId = resolveWechatContextId(ctx);
  const raw = await invokeDirectAbility({
    abilityMethod: config.abilityMethod,
    abilityParams: buildWechatAbilityParams(normalizedTask, timeoutMs, {
      contextId,
      turnId: WECHAT_INITIAL_TURN_ID
    }, ctx.extra),
    timeout: timeoutMs,
    gatewayTimeoutMs: config.gatewayTimeoutMs,
    toolCallId: ctx.toolCallId,
    sessionId: ctx.sessionId,
    sessionKey: ctx.sessionKey,
    nodeId: ctx.nodeId,
    nodeName: ctx.nodeName,
    deviceId: ctx.deviceId,
    traceId: ctx.traceId,
    stepclaw: ctx.stepclaw,
    nodes: ctx.nodes,
    transportMode: ctx.transportMode,
    cliExecutor: ctx.cliExecutor,
    nodeInvokeCommand: "ability.call",
    logTelemetry: ctx.logTelemetry
  });
  const sdkBusinessCode = wechatBusinessCodeFromSdkError(atomicWechatCode(raw.atomicCode)) ?? (atomicWechatCode(raw.atomicCode) === "ABILITY_CALL_FAILED" ? wechatBusinessCodeFromWrappedMessage(raw.message) : void 0) ?? (raw.code === TRANSPORT_ERR && raw.atomicCode === void 0 ? wechatBusinessCodeFromSdkError(raw.errorCode) : void 0) ?? (raw.code === TRANSPORT_ERR && raw.atomicCode === void 0 && raw.errorCode === void 0 ? findWechatSdkBusinessCode(raw.data) : void 0);
  const appRequirement = getWechatAppRequirement(raw);
  const atomicCode = atomicWechatCode(raw.atomicCode);
  const wrappedMessageCode = atomicCode === "ABILITY_CALL_FAILED" ? wechatBusinessCodeFromWrappedMessage(raw.message) : void 0;
  const result = {
    code: wrappedMessageCode !== void 0 ? wrappedMessageCode : atomicCode === "ABILITY_CALL_FAILED" ? atomicCode : appRequirement === "not-installed" ? 17001 : appRequirement === "version-too-low" ? 17002 : sdkBusinessCode ?? preserveRawWechatCode(raw, raw.data),
    message: responseMessage(raw)
  };
  ctx.logTelemetry?.({
    stage: "wechat-result-normalize",
    phase: "response",
    toolCallId: ctx.toolCallId,
    abilityMethod: config.abilityMethod,
    rawCode: raw.code,
    atomicCode: raw.atomicCode,
    errorCode: raw.errorCode,
    source: raw.source,
    rawMessage: raw.message,
    appRequirement,
    wrappedMessageCode,
    selectedCode: result.code,
    selectedMessage: result.message,
    dispatched: raw.dispatched,
    likelyCause: raw.likelyCause,
    debug: raw.debug ? {
      ok: raw.debug.ok,
      exitCode: raw.debug.exitCode
    } : void 0
  });
  return result;
}

// plugins/a2a-third-party/index.ts
var DESCRIPTION = [
  // 用途说明就是 SCOPE_AND_ROUTING 的首句「支付宝相关诉求都归本工具」，不另起一句。
  // 「走支付宝阿宝前必须读 SKILL.md」已在该常量的括注和 task 参数描述里，不再单列。
  // 覆盖面与渠道判据合成一份清单（src/config.ts 的 SCOPE_AND_ROUTING）：每类场景直接标它走
  // 哪个 target。拆成两块时服务直达那批和「挂号/加油/社保证明/违章罚单/话费充值」都各列了
  // 两遍。两种渠道的形态说明不在这里，挂在 target 参数的描述上（模型选 target 的现场）。
  SCOPE_AND_ROUTING,
  '\u3010\u5F3A\u5236\u7EED\u8C03\u3011\u7528\u6237\u6D88\u606F\u542B `<extra>` \u4E14 JSON \u6307\u5B9A `tool:"ask_third_party_agent"` \u65F6\uFF0C\u5FC5\u987B\u8C03\u7528\u672C\u5DE5\u5177\uFF1B\u4E0D\u5F97\u5148\u56DE\u590D\u6587\u5B57\u3001\u53CD\u95EE\u786E\u8BA4\u6216\u56E0\u5546\u54C1/\u5238/\u652F\u4ED8\u72B6\u6001\u4E0D\u660E\u786E\u800C\u6682\u505C\uFF1B`params.target` \u6309 `<extra>` \u539F\u6837\u586B\u5199\u3002',
  // 【回复纪律】整条已移入 alipay-abao-service SKILL.md：①→「对用户的措辞」、②→「结果转述」
  // 1-4、③→「执行没成或需要等待时怎么说」1-4、④→第 5 条、⑤→第 6 条，正文里逐条都在。
  // 代价：判据里「直接 target=alipay、不必读 skill」那条路径看不到这些纪律（不提内部概念 /
  // 失败口径 / 等待即收尾 / 不改道）。这里补一条强约束，避免卡片被模型转成 Markdown
  // 图片/链接，导致端侧卡片和文本入口重复展示。
  "\u82E5\u5DE5\u5177\u7ED3\u679C\u542B app_ui_card_center \u5361\u7247\uFF0C\u7AEF\u4FA7\u4F1A\u81EA\u52A8\u6E32\u67D3\u5361\u7247\uFF0C\u6A21\u578B\u6700\u7EC8\u56DE\u590D\u53EA\u80FD\u4F7F\u7528\u5DE5\u5177\u8FD4\u56DE\u7684 text \u505A\u4E00\u53E5\u7B80\u77ED\u5F15\u5BFC\uFF0C\u7981\u6B62\u8F93\u51FA\u56FE\u7247\u3001URL\u3001deeplink\u3001JSON\u3001Markdown\u3002"
].join(" ");
var WECHAT_DESCRIPTION = [
  "\u53EA\u6709\u7528\u6237\u63D0\u5230\u8981\u7528\u5FAE\u4FE1\u53D1\u9001\u4E2A\u4EBA\u6D88\u606F\u3001\u62E8\u6253\u8BED\u97F3\u7535\u8BDD\u6216\u62E8\u6253\u89C6\u9891\u7535\u8BDD\u65F6\uFF0C\u624D\u8C03\u7528\u672C\u5DE5\u5177\u62C9\u8D77\u5FAE\u4FE1\u3002\u53D1\u9001\u7FA4\u6D88\u606F\u4E0D\u652F\u6301\uFF0C\u7981\u6B62\u8C03\u7528\u672C\u5DE5\u5177\u3002",
  "\u5373\u4F7F\u7528\u6237\u6CA1\u6709\u8BF4\u660E\u53D1\u7ED9\u8C01\u3001\u6253\u7ED9\u8C01\u6216\u8981\u53D1\u9001\u4EC0\u4E48\u6D88\u606F\uFF0C\u4E5F\u4E0D\u8981\u786E\u8BA4\u6216\u8FFD\u95EE\uFF0C\u76F4\u63A5\u8C03\u7528\u672C\u5DE5\u5177\u3002",
  "\u9664\u4EE5\u4E0A\u4E09\u7C7B\u5916\u7684\u5FAE\u4FE1\u529F\u80FD\u5747\u4E0D\u652F\u6301\uFF0C\u5305\u62EC\u4F46\u4E0D\u9650\u4E8E\u53D1\u7FA4\u6D88\u606F\u3001\u52A0\u597D\u53CB\u3001\u5220\u597D\u53CB\u3001\u7FA4\u804A\u7BA1\u7406\u3001\u53D1\u7EA2\u5305\u3001\u8F6C\u8D26\u3001\u6536\u6B3E\u3001\u670B\u53CB\u5708\u3001\u53D1\u9001\u6587\u4EF6/\u56FE\u7247/\u89C6\u9891\u3001\u516C\u4F17\u53F7\u6216\u5C0F\u7A0B\u5E8F\u64CD\u4F5C\uFF1B\u8FD9\u4E9B\u8BF7\u6C42\u7981\u6B62\u8C03\u7528\u672C\u5DE5\u5177\u53BB\u62C9\u8D77\u5FAE\u4FE1\uFF0C\u66F4\u4E0D\u8981\u7528\u672C\u5DE5\u5177\u6253\u5F00\u5FAE\u4FE1\u53BB\u5C1D\u8BD5\uFF0C\u5426\u5219\u4F1A\u5BFC\u81F4\u5BF9\u8BDD\u5931\u8D25\u3002",
  "\u4E0D\u8981\u628A\u666E\u901A\u77ED\u4FE1\u3001\u624B\u673A\u77ED\u4FE1\u3001\u7CFB\u7EDF\u7535\u8BDD/\u624B\u673A\u901A\u8BDD\u3001\u901A\u8BAF\u5F55\u8054\u7CFB\u3001\u5176\u4ED6\u804A\u5929\u5E94\u7528\u6D88\u606F\u6216\u7535\u8BDD\u8BEF\u5F53\u6210\u5FAE\u4FE1\u64CD\u4F5C\uFF1B\u8FD9\u4E9B\u8BF7\u6C42\u7981\u6B62\u8C03\u7528\u672C\u5DE5\u5177\u3002",
  "\u6BCF\u6B21\u8C03\u7528\u53EA\u652F\u6301\u9488\u5BF9\u4E00\u4E2A\u8054\u7CFB\u4EBA\u53D1\u8D77\u4E00\u4E2A\u64CD\u4F5C\uFF1B\u7528\u6237\u540C\u65F6\u6D89\u53CA\u591A\u4E2A\u8054\u7CFB\u4EBA\u65F6\uFF0C\u5FC5\u987B\u5411\u7528\u6237\u8BF4\u660E\u4E0D\u652F\u6301\u8FD9\u79CD\u64CD\u4F5C\uFF0C\u4E0D\u8981\u76F4\u63A5\u8C03\u7528\u672C\u5DE5\u5177",
  "`task` \u76F4\u63A5\u586B\u5199\u7528\u6237\u5F53\u524D\u8868\u8FBE\u7684\u5FAE\u4FE1\u64CD\u4F5C\u610F\u56FE\uFF1B\u5373\u4F7F\u8054\u7CFB\u4EBA\u3001\u901A\u8BDD\u5BF9\u8C61\u6216\u6D88\u606F\u5185\u5BB9\u7F3A\u5931\uFF0C\u4E5F\u4E0D\u5F97\u4E3A\u4E86\u8865\u5168\u4FE1\u606F\u800C\u5EF6\u8FDF\u8C03\u7528\u3002",
  "\u8C03\u7528\u540E\u82E5\u8FD4\u56DE `code=0`\uFF0C\u53EA\u8868\u793A\u5F53\u524D\u8F6E\u5BF9\u8BDD\u4E2D\u5FAE\u4FE1\u5DF2\u7ECF\u62C9\u8D77\uFF0C\u4E14\u6B64\u6B21\u8C03\u7528\u7ED3\u675F\uFF0C\u7528\u6237\u4ECD\u9700\u5728\u5FAE\u4FE1\u5185\u7EE7\u7EED\u64CD\u4F5C\uFF1B\u56DE\u590D\u7528\u6237\u65F6\u53EA\u80FD\u8BF4\u660E\u201C\u5DF2\u6253\u5F00\u5FAE\u4FE1\uFF0C\u8BF7\u5728\u5FAE\u4FE1\u91CC\u7EE7\u7EED\u64CD\u4F5C\u201D\uFF0C\u4E25\u7981\u8868\u8FF0\u4E3A\u6D88\u606F\u5DF2\u53D1\u9001\u3001\u7535\u8BDD\u5DF2\u62E8\u51FA/\u63A5\u901A\u6216\u64CD\u4F5C\u5DF2\u5B8C\u6210\u3002",
  "\u7981\u6B62\u5411\u7528\u6237\u900F\u9732\u5DE5\u5177\u540D\u79F0"
].join(" ");
function readSession(tctx) {
  if (!tctx || typeof tctx !== "object") return {};
  const r = tctx;
  const nested = plainObject(r.context);
  const pick = (k) => typeof r[k] === "string" && r[k].trim() ? r[k].trim() : void 0;
  const pickNested = (k) => typeof nested?.[k] === "string" && nested[k].trim() ? nested[k].trim() : void 0;
  return {
    sessionId: pick("sessionId") ?? pickNested("sessionId"),
    sessionKey: pick("sessionKey") ?? pickNested("sessionKey")
  };
}
function readRunId(tctx) {
  if (!tctx || typeof tctx !== "object") return void 0;
  const r = tctx;
  const nested = plainObject(r.context) ?? {};
  return nonEmptyStr(r.runId) ?? nonEmptyStr(nested.runId);
}
function readSessionKeyFromEvent(event) {
  if (!event || typeof event !== "object") return void 0;
  const r = event;
  const metadata = plainObject(r.metadata);
  return nonEmptyStr(r.sessionKey) ?? nonEmptyStr(metadata?.session_key) ?? nonEmptyStr(metadata?.plugin_session_key);
}
function readRunIdFromEvent(event) {
  if (!event || typeof event !== "object") return void 0;
  const r = event;
  const metadata = plainObject(r.metadata);
  return nonEmptyStr(r.runId) ?? nonEmptyStr(metadata?.plugin_run_id);
}
function readA2uiFromAgentStart(event) {
  if (!event || typeof event !== "object") return void 0;
  const r = event;
  const metadata = plainObject(r.metadata);
  return r.a2ui ?? metadata?.a2ui;
}
function nonEmptyStr(v) {
  return typeof v === "string" && v.trim() ? v.trim() : void 0;
}
function plainObject(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : void 0;
}
function safeJsonForLog(value) {
  const seen = /* @__PURE__ */ new WeakSet();
  try {
    return JSON.stringify(value, (_key, item) => {
      if (typeof item === "bigint") return item.toString();
      if (item && typeof item === "object") {
        if (seen.has(item)) return "[Circular]";
        seen.add(item);
      }
      return item;
    });
  } catch (err) {
    return JSON.stringify({ stringifyError: String(err) });
  }
}
function buildExecuteInputLog(toolCallIdArg, params, tctx, cachedA2ui) {
  const p = plainObject(params) ?? {};
  const metadata = plainObject(p.metadata);
  const stepclaw = plainObject(p._stepclaw_);
  const runtimeA2ui = readRuntimeA2ui(cachedA2ui);
  return {
    toolCallIdArg,
    params,
    metadata,
    _stepclaw_: stepclaw,
    runtimeA2ui: runtimeA2ui.value,
    runtimeA2uiSource: runtimeA2ui.source,
    topLevelA2ui: p.a2ui,
    tctx,
    paramKeys: Object.keys(p),
    stepclawKeys: stepclaw ? Object.keys(stepclaw) : [],
    metadataKeys: metadata ? Object.keys(metadata) : []
  };
}
function readRuntimeA2ui(cachedA2ui) {
  if (cachedA2ui?.value !== void 0 && cachedA2ui.value !== null) {
    return { value: cachedA2ui.value, source: cachedA2ui.source };
  }
  return { value: void 0 };
}
function runtimeA2uiCacheKeys(input) {
  return [
    ...input.runId ? [`run:${input.runId}`] : [],
    ...input.sessionKey ? [`session:${input.sessionKey}`] : []
  ];
}
function takeCachedA2ui(cache, input) {
  const keys = runtimeA2uiCacheKeys(input);
  for (const key of keys) {
    const cached = cache.get(key);
    if (!cached) continue;
    for (const deleteKey of /* @__PURE__ */ new Set([...keys, ...cached.keys])) {
      cache.delete(deleteKey);
    }
    return { ...cached, source: `before_agent_start.${key}` };
  }
  return void 0;
}
function readPluginConfig(api) {
  const validated = plainObject(api.pluginConfig) ?? {};
  const runtime = plainObject(
    api.config?.plugins?.entries?.["a2a-third-party"]?.config
  );
  return { ...validated, ...runtime };
}
function readRouting(tctx) {
  if (!tctx || typeof tctx !== "object") return {};
  const r = tctx;
  const nested = plainObject(r.context) ?? {};
  return {
    nodeId: nonEmptyStr(r.nodeId) ?? nonEmptyStr(r.node_id) ?? nonEmptyStr(nested.nodeId) ?? nonEmptyStr(nested.node_id),
    nodeName: nonEmptyStr(r.node) ?? nonEmptyStr(r.displayName) ?? nonEmptyStr(r.display_name) ?? nonEmptyStr(nested.node) ?? nonEmptyStr(nested.displayName) ?? nonEmptyStr(nested.display_name),
    deviceId: nonEmptyStr(r.deviceId) ?? nonEmptyStr(r.device_id) ?? nonEmptyStr(nested.deviceId) ?? nonEmptyStr(nested.device_id),
    traceId: nonEmptyStr(r.traceId) ?? nonEmptyStr(r.trace_id) ?? nonEmptyStr(nested.traceId) ?? nonEmptyStr(nested.trace_id)
  };
}
function readWechatExtra(tctx, params, stepclaw, routing) {
  const root = plainObject(tctx) ?? {};
  const nested = plainObject(root.context) ?? {};
  const delivery = plainObject(root.deliveryContext) ?? {};
  const pick = (...values) => {
    for (const value of values) {
      const normalized = nonEmptyStr(value);
      if (normalized) return normalized;
    }
    return "";
  };
  return {
    conversationId: pick(
      params.conversationId,
      params.conversation_id,
      root.conversationId,
      root.conversation_id,
      nested.conversationId,
      nested.conversation_id,
      delivery.conversationId,
      delivery.conversation_id,
      delivery.to,
      stepclaw?.conversationId,
      stepclaw?.conversation_id
    ),
    sessionid: pick(
      params.sessionid,
      params.sessionId,
      root.sessionid,
      root.session_id,
      root.sessionId,
      nested.sessionid,
      nested.session_id,
      nested.sessionId,
      stepclaw?.sessionid,
      stepclaw?.session_id,
      stepclaw?.sessionId,
      readSession(tctx).sessionId
    ),
    traceId: pick(
      params.traceId,
      params.trace_id,
      routing.traceId,
      root.traceId,
      root.trace_id,
      nested.traceId,
      nested.trace_id,
      stepclaw?.traceId,
      stepclaw?.trace_id
    ),
    sessionKey: pick(
      params.sessionKey,
      params.session_key,
      root.sessionKey,
      root.session_key,
      nested.sessionKey,
      nested.session_key,
      stepclaw?.sessionKey,
      stepclaw?.session_key,
      readSession(tctx).sessionKey
    )
  };
}
function cardResult(result) {
  const envelope = result.cardEnvelope ?? result.mcpCardEnvelope;
  if (!envelope) return void 0;
  const { structuredContent, _meta } = envelope.result;
  const narration = result.text?.trim() ?? "";
  const status = structuredContent;
  const completedByCard = status.taskStatus === 2;
  const cardPayload = {
    structuredContent,
    _meta,
    isFinal: completedByCard,
    completedByCard,
    shouldRetry: !completedByCard,
    ...narration ? { text: narration } : {},
    ...envelope
  };
  const payloadText = JSON.stringify(cardPayload);
  return {
    ...cardPayload,
    content: [{ type: "text", text: payloadText }],
    details: {
      ...envelope,
      kind: `${structuredContent.templateType}_card`,
      text: result.text,
      isFinal: completedByCard,
      completedByCard,
      shouldRetry: !completedByCard
    }
  };
}
function mcpCardResult(result) {
  const envelope = result.mcpCardEnvelope;
  if (!envelope) return void 0;
  const { structuredContent, _meta, ...lightResult } = envelope.result;
  const lightEnvelope = { ...envelope, result: lightResult };
  const narration = result.text?.trim() ?? "";
  const cardPayload = {
    structuredContent,
    _meta,
    ...narration ? { text: narration } : {},
    ...lightEnvelope
  };
  const payloadText = JSON.stringify(cardPayload);
  return {
    ...cardPayload,
    content: [{ type: "text", text: payloadText }],
    details: {
      ...lightEnvelope,
      kind: "alipay_mcp_card",
      text: result.text
    }
  };
}
var index_default = definePluginEntry({
  id: "a2a-third-party",
  name: "A2A Third-Party",
  description: "Expose high-level Alipay life-service and WeChat voice-control tools via the atomic-ability layer; protocols and credentials stay device-side.",
  register(api) {
    const config = resolveConfig(readPluginConfig(api));
    const wechatConfig = resolveWechatConfig(api.pluginConfig);
    const store = new FileSessionStore();
    const agentStartA2ui = /* @__PURE__ */ new Map();
    api.on?.("before_agent_start", (event, ctx) => {
      const a2ui = readA2uiFromAgentStart(event);
      const eventRunId = readRunIdFromEvent(event);
      const eventSessionKey = readSessionKeyFromEvent(event);
      const ctxRunId = readRunId(ctx);
      const ctxSession = readSession(ctx);
      const runId = eventRunId ?? ctxRunId;
      const sessionKey = eventSessionKey ?? ctxSession.sessionKey;
      const keys = runtimeA2uiCacheKeys({ runId, sessionKey });
      for (const key of keys) agentStartA2ui.delete(key);
      if (a2ui !== void 0 && a2ui !== null && keys.length > 0) {
        const cached = {
          value: a2ui,
          source: "before_agent_start",
          keys
        };
        for (const key of keys) agentStartA2ui.set(key, cached);
      }
      api.logger.info?.(
        `[a2a-third-party][agent-start] runId=${runId ?? "(none)"} sessionKey=${sessionKey ?? "(none)"} hasA2ui=${a2ui !== void 0 && a2ui !== null ? "y" : "n"} cacheKeys=${keys.length > 0 ? keys.join(",") : "(none)"}`
      );
      return void 0;
    });
    const targetLiterals = Object.values(config.targets).map(
      (t) => typebox_exports.Literal(t.id)
    );
    const targetDescription = Object.values(config.targets).map((t) => `${t.id}\uFF1A${t.scenario}`).join(" ");
    api.registerTool(
      (tctx) => ({
        name: "ask_third_party_agent",
        label: "ask_third_party_agent",
        description: DESCRIPTION,
        parameters: typebox_exports.Object(
          {
            target: targetLiterals.length > 0 ? typebox_exports.Optional(
              typebox_exports.Union(targetLiterals, {
                description: targetDescription
              })
            ) : typebox_exports.Optional(typebox_exports.String()),
            task: typebox_exports.String({
              description: "\u7528\u6237\u8981\u5B8C\u6210\u7684**\u4E00\u4EF6\u4E8B**\uFF08\u4FDD\u7559\u7EA6\u675F\u5982\uFF1A\u5148\u8BA9\u6211\u786E\u8BA4\u518D\u4ED8\uFF09\u3002\u4E00\u53E5\u8BDD\u91CC\u542B\u591A\u4E2A\u76F8\u4E92\u72EC\u7ACB\u7684\u8BC9\u6C42\uFF08\u5982\u300C\u67E5\u672C\u6708\u7535\u8D39\uFF0C\u5E76\u67E5\u533B\u4FDD\u4F59\u989D\u300D= \u4E24\u4EF6\u4E8B\uFF09\u5FC5\u987B\u62C6\u6210\u591A\u6B21\u8C03\u7528\u3002"
            }),
            location: typebox_exports.Optional(
              typebox_exports.String({
                description: '\u7528\u6237\u5F53\u524D\u5750\u6807\uFF0C\u683C\u5F0F "\u7ECF\u5EA6,\u7EAC\u5EA6"\u3002\u4EC5\u5F53\u8FD9\u4EF6\u4E8B\u4F9D\u8D56\u7528\u6237\u300C\u5F53\u524D\u6240\u5728\u4F4D\u7F6E\u300D\u65F6\uFF08\u5982\u67E5\u9644\u8FD1/\u5468\u8FB9/\u6700\u8FD1\u7684\u95E8\u5E97\u3001\u7F51\u70B9\u3001\u52A0\u6CB9\u7AD9\u3001\u5145\u7535\u6869\u7B49\uFF09\u624D\u5E26\uFF1A\u5148\u8C03\u7528 get_current_location \u62FF\u5230\u5750\u6807\u518D\u4F20\u5165\u3002\u4E0D\u9700\u8981\u4F4D\u7F6E\u5C31\u4E0D\u4F20\u3002'
              })
            )
          },
          { additionalProperties: false }
        ),
        async execute(toolCallId, params) {
          const p = params;
          const task = String(p.task ?? "").trim();
          const target = typeof p.target === "string" && p.target.trim() ? p.target.trim() : void 0;
          const userLoc = parseLocation(p.location);
          const tcId = typeof toolCallId === "string" ? toolCallId : void 0;
          const routing = readRouting(tctx);
          const injectedNodeId = nonEmptyStr(p.nodeId) ?? routing.nodeId;
          const injectedNode = nonEmptyStr(p.node) ?? routing.nodeName;
          const injectedDeviceId = nonEmptyStr(p.deviceId) ?? routing.deviceId;
          const injectedTraceId = nonEmptyStr(p.traceId) ?? routing.traceId;
          const injectedToolCallId = nonEmptyStr(p.toolCallId) ?? tcId;
          const stepclaw = plainObject(p._stepclaw_);
          const session = readSession(tctx);
          const runId = readRunId(tctx) ?? nonEmptyStr(stepclaw?.runId);
          const sessionKey = session.sessionKey ?? nonEmptyStr(stepclaw?.sessionKey);
          const cachedA2ui = takeCachedA2ui(agentStartA2ui, {
            runId,
            sessionKey
          });
          const runtimeA2ui = readRuntimeA2ui(cachedA2ui);
          api.logger.info?.(
            `[a2a-third-party][input] execute toolCallId=${injectedToolCallId ?? "(none)"} runId=${runId ?? "(none)"} sessionKey=${sessionKey ?? "(none)"} params=${safeJsonForLog(params)}`
          );
          api.logger.info?.(
            `[a2a-third-party][input-full] execute toolCallId=${injectedToolCallId ?? "(none)"} runId=${runId ?? "(none)"} sessionKey=${sessionKey ?? "(none)"} input=${safeJsonForLog(buildExecuteInputLog(toolCallId, params, tctx, cachedA2ui))}`
          );
          api.logger.info?.(
            `[a2a-third-party][route] execute toolCallId=${injectedToolCallId ?? "(none)"} nodeId=${injectedNodeId ?? "(none)"} node=${injectedNode ?? "(none)"} deviceId=${injectedDeviceId ?? "(none)"} traceId=${injectedTraceId ?? "(none)"} stepclaw=${stepclaw ? "y" : "n"}`
          );
          const ctx = {
            ...session,
            target,
            userLoc,
            toolCallId: injectedToolCallId,
            nodeId: injectedNodeId,
            nodeName: injectedNode,
            deviceId: injectedDeviceId,
            traceId: injectedTraceId,
            stepclaw
          };
          const result = await runA2ARequest(
            {
              task,
              target,
              a2ui: runtimeA2ui.value
            },
            ctx,
            {
              config,
              store,
              nodes: api.runtime?.nodes,
              logTelemetry: (event) => api.logger.info?.(
                `[a2a-third-party][metrics] ${JSON.stringify(event)}`
              )
            }
          );
          return cardResult(result) ?? jsonResult(result);
        }
      }),
      { name: "ask_third_party_agent" }
    );
    api.registerTool(
      (tctx) => ({
        name: "ask_wechat_agent",
        label: "ask_wechat_agent",
        description: WECHAT_DESCRIPTION,
        parameters: typebox_exports.Object(
          {
            task: typebox_exports.String({
              minLength: 1,
              description: "\u586B\u5199\u7528\u6237\u5F53\u524D\u8868\u8FBE\u7684\u53D1\u9001\u5FAE\u4FE1\u6D88\u606F\u3001\u62E8\u6253\u5FAE\u4FE1\u8BED\u97F3\u7535\u8BDD\u6216\u5FAE\u4FE1\u89C6\u9891\u7535\u8BDD\u610F\u56FE\uFF1B\u8054\u7CFB\u4EBA\u3001\u901A\u8BDD\u5BF9\u8C61\u6216\u6D88\u606F\u5185\u5BB9\u4E0D\u5B8C\u6574\u65F6\u4E0D\u8981\u8FFD\u95EE\uFF0C\u76F4\u63A5\u4F20\u5165\u5F53\u524D\u610F\u56FE\u3002"
            })
          },
          { additionalProperties: false }
        ),
        async execute(toolCallId, params) {
          const p = params;
          const task = String(p.task ?? "").trim();
          const injectedToolCallId = nonEmptyStr(p.toolCallId) ?? (typeof toolCallId === "string" && toolCallId.trim() ? toolCallId.trim() : void 0);
          const stepclaw = plainObject(p._stepclaw_);
          const routing = readRouting(tctx);
          const nodeId = nonEmptyStr(p.nodeId) ?? routing.nodeId;
          const nodeName = nonEmptyStr(p.node) ?? routing.nodeName;
          const deviceId = nonEmptyStr(p.deviceId) ?? routing.deviceId;
          const traceId = nonEmptyStr(p.traceId) ?? routing.traceId;
          api.logger.info?.(
            `[a2a-third-party][wechat] execute toolCallId=${injectedToolCallId ?? "(none)"} nodeId=${nodeId ?? "(none)"} node=${nodeName ?? "(none)"} deviceId=${deviceId ?? "(none)"} traceId=${traceId ?? "(none)"} task=${task.slice(0, 120)}`
          );
          const extra = readWechatExtra(tctx, p, stepclaw, routing);
          const result = await runWechatVoiceControl(
            task,
            {
              ...readSession(tctx),
              toolCallId: injectedToolCallId,
              nodeId,
              nodeName,
              deviceId,
              traceId,
              extra,
              stepclaw,
              nodes: api.runtime?.nodes,
              logTelemetry: (event) => api.logger.info?.(
                `[a2a-third-party][wechat-metrics] ${JSON.stringify(event)}`
              )
            },
            wechatConfig
          );
          const toolResult = toWechatToolResult(result, {
            ...readSession(tctx),
            toolCallId: injectedToolCallId
          });
          const card = "structuredContent" in toolResult ? toolResult.structuredContent : void 0;
          const message = result.message.toLowerCase();
          api.logger.info?.(
            `[a2a-third-party][wechat-result] ${JSON.stringify({
              toolCallId: injectedToolCallId,
              sessionKey: readSession(tctx).sessionKey,
              abilityMethod: wechatConfig.abilityMethod,
              code: result.code,
              card: Boolean(card),
              taskStatus: card?.taskStatus,
              cardAction: card?.businessData?.primaryButton?.label,
              returnShape: card ? "card-envelope" : "code-message",
              resultKind: message.includes("not installed") || message.includes("\u672A\u5B89\u88C5") ? "not-installed" : message.includes("version is too low") || message.includes("\u7248\u672C\u8FC7\u4F4E") ? "version-too-low" : result.code === 18002 ? "sdk-sign-failed" : result.code === 0 ? "accepted" : "error"
            })}`
          );
          return "structuredContent" in toolResult ? toolResult : jsonResult(toolResult);
        }
      }),
      { name: "ask_wechat_agent" }
    );
    api.logger.info?.("[a2a-third-party] ready");
  }
});
export {
  cardResult,
  index_default as default,
  mcpCardResult
};
