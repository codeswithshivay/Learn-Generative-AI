import tokenize

with open('sample.py', 'rb') as source_file:
   tokens = tokenize.tokenize(source_file.readline)
   
   for token in tokens:
      print('Token: ', token)