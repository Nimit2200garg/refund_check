"""Makes calc-values.json from calc.py, the Python version of the refund maths written before this page existed.
Run: python3 make_values.py path/to/calc.py"""
import importlib.util, json, random, sys
spec = importlib.util.spec_from_file_location('calc', sys.argv[1]); calc = importlib.util.module_from_spec(spec); spec.loader.exec_module(calc)
random.seed(48)
ISSUES = ['broken', 'leaking', 'wrong', 'missing', 'other']
out = []
while len(out) < 400:
    items = []
    for n in range(random.randint(1, 4)):
        it = {'sku': f's{n}', 'name': f'Item {n}', 'qty': random.randint(1, 9), 'price': random.randint(1, 3000)}
        if random.random() < .3:
            it['parts'] = [{'name': p, 'value': random.randint(50, 900)} for p in ('a', 'b', 'c')]
            it['only_as_set'] = random.random() < .3
        items.append(it)
    sub = sum(i['qty'] * i['price'] for i in items)
    o = {'items': items, 'discount': random.choice([0, 0, random.randint(1, max(1, sub // 2))]), 'shipping': random.choice([0, 49, 99])}
    o['already_refunded'] = random.choice([0, 0, 0, random.randint(0, sub - o['discount'])])
    lines = []
    for it in random.sample(items, random.randint(1, len(items))):
        l = {'sku': it['sku'], 'qty': random.randint(1, it['qty'] + 1), 'issue': random.choice(ISSUES)}
        if random.random() < .4: l['qty'] = it['qty']; l['issue'] = 'broken'
        if it.get('parts') and random.random() < .5: l['part'] = random.choice('abc')
        lines.append(l)
    h = random.choice([1, 47, 48, 49, 72])
    c = {'order': o, 'delivered': '2026-12-10 10:00', 'messaged': f'2026-12-{10 + (10 + h) // 24:02d} {(10 + h) % 24:02d}:00'}
    wants = random.choice(['refund', 'refund', 'replacement'])
    out.append({'case': c, 'lines': lines, 'wants': wants, 'amount': calc.amount(o, lines), 'decide': list(calc.decide(c, lines, wants))})
json.dump(out, open('calc-values.json', 'w'), separators=(',', ':'))
