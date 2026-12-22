from redis import Redis
from rq import Queue

queue = Queue(Redis(
   host="redis-13695.crce217.ap-south-1-1.ec2.cloud.redislabs.com",
   port=13695,
   password="IoN0RiDf6boJG3QDctkUUmGWCc1t7EsA"
))

# Queue query
